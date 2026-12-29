import { Router, Request, Response } from 'express';
import { db, logActivity } from '../db/database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

/**
 * دروستکردنی فرۆشتنی نوێ (کاش، قەرز، یان قیست)
 */
router.post('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const {
            customer_id,
            sale_type, // 'cash' | 'debt' | 'installment'
            currency = 'USD',
            exchange_rate,
            items, // [ { product_id, phone_item_id, quantity, unit_price, unit_cost, item_name, imei } ]
            discount = 0,
            paid_amount = 0,
            notes,
            debt_due_date, // تایبەت بە قەرز: بەرواری دانەوەی قەرز (YYYY-MM-DD)
            // تایبەت بە قیست: { cash_price, installment_price, down_payment, calculation_mode, months_count, monthly_payment, first_due_date, start_date }
            installment_data
        } = req.body;

        if (!sale_type || !items || !items.length) {
            return res.status(400).json({ success: false, message: 'تکایە جۆری فرۆشتن و کاڵاکان دیاری بکە.' });
        }

        if ((sale_type === 'debt' || sale_type === 'installment') && !customer_id) {
            return res.status(400).json({ success: false, message: 'بۆ فرۆشتن بە قیست یان قەرز پێویستە کڕیار هەڵبژێریت.' });
        }

        // وەرگرتنی نرخی ڕۆژی دۆلار ئەگەر نەدرابوو
        let activeRate = Number(exchange_rate);
        if (!activeRate || activeRate <= 0) {
            const rateRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('exchange_rate') as any;
            activeRate = rateRow ? Number(rateRow.value) : 153000;
        }

        // هەژمارکردنی کۆی گشتی کاڵاکان (نرخی کاش)
        let subtotal = 0;
        for (const item of items) {
            const qty = Math.max(1, Number(item.quantity) || 1);
            const price = Math.max(0, Number(item.unit_price) || 0);
            subtotal += price * qty;
        }

        const cleanDiscount = Math.max(0, Number(discount) || 0);
        const cleanPaid = Math.max(0, Number(paid_amount) || 0);

        // ئەگەر قیست بوو، نرخی گشتی یەکسانە بە نرخی فرۆشتنی قیست (installment_price)
        let final_total = Math.max(0, subtotal - cleanDiscount);
        if (sale_type === 'installment' && installment_data?.installment_price && Number(installment_data.installment_price) > 0) {
            final_total = Number(installment_data.installment_price);
        }

        const remaining_amount = Math.max(0, final_total - cleanPaid);

        // ترانزاکشنی فرۆشتن (دەبێت هەمووی پێکەوە سەربکەوێت)
        const createSaleTx = db.transaction(() => {
            // پشکنینی بەردەستبوونی کۆگا و ئامێرەکان پێش تۆمارکردن
            for (const item of items) {
                const qty = Math.max(1, Number(item.quantity) || 1);
                if (item.phone_item_id) {
                    const phoneRow = db.prepare('SELECT id, imei_1, status FROM phone_items WHERE id = ?').get(item.phone_item_id) as any;
                    if (!phoneRow || phoneRow.status !== 'in_stock') {
                        throw new Error(`ئامێری مۆبایلی (${item.item_name}) بەردەست نییە یان پێشتر فرۆشراوە.`);
                    }
                } else {
                    const prodRow = db.prepare('SELECT id, name, stock_quantity FROM products WHERE id = ?').get(item.product_id) as any;
                    if (!prodRow || prodRow.stock_quantity < qty) {
                        throw new Error(`عەدەدی پێویست لە کۆگادا نەماوە بۆ (${prodRow?.name || item.item_name}). بەردەست: ${prodRow?.stock_quantity ?? 0}`);
                    }
                }
            }

            // ژمارەی فەرمی پسوولە
            const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const maxRow = db.prepare('SELECT COALESCE(MAX(id), 0) as max_id FROM sales').get() as any;
            const invoice_no = `INV-${dateStr}-${String(maxRow.max_id + 1).padStart(4, '0')}`;

            let saleStatus = 'completed';
            if (sale_type === 'debt' && remaining_amount > 0) saleStatus = 'debt_active';
            if (sale_type === 'installment' && remaining_amount > 0) saleStatus = 'installment_active';

            // ١. تۆمارکردنی پسوولەی سەرەکی
            const saleStmt = db.prepare(`
                INSERT INTO sales (
                    invoice_no, customer_id, sale_type, currency, exchange_rate,
                    subtotal, discount, final_total, paid_amount, remaining_amount,
                    status, cashier_id, notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);

            const saleResult = saleStmt.run(
                invoice_no, customer_id || null, sale_type, currency, activeRate,
                subtotal, cleanDiscount, final_total, cleanPaid, remaining_amount,
                saleStatus, req.user!.id, notes || null
            );

            const sale_id = Number(saleResult.lastInsertRowid);

            // ٢. زیادکردنی کاڵاکانی ناو پسوولە و کەمکردنەوەی کۆگا
            const saleItemStmt = db.prepare(`
                INSERT INTO sale_items (
                    sale_id, product_id, phone_item_id, item_name, imei, quantity, unit_price, total_price, unit_cost
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);

            for (const item of items) {
                const qty = Math.max(1, Number(item.quantity) || 1);
                const price = Math.max(0, Number(item.unit_price) || 0);
                saleItemStmt.run(
                    sale_id, item.product_id, item.phone_item_id || null, item.item_name,
                    item.imei || null, qty, price, price * qty, Number(item.unit_cost) || 0
                );

                // ئەگەر مۆبایل بوو، دۆخی ئامێرەکە بگۆڕە بۆ فرۆشراو
                if (item.phone_item_id) {
                    let phoneStatus = 'sold_cash';
                    if (sale_type === 'debt') phoneStatus = 'sold_debt';
                    if (sale_type === 'installment') phoneStatus = 'sold_installment';

                    db.prepare('UPDATE phone_items SET status = ? WHERE id = ?').run(phoneStatus, item.phone_item_id);
                }

                // کەمکردنەوەی عەدەدی کۆگا
                db.prepare(`
                    UPDATE products 
                    SET stock_quantity = MAX(0, stock_quantity - ?), updated_at = datetime('now', 'localtime') 
                    WHERE id = ?
                `).run(qty, item.product_id);
            }

            // ٣. ئەگەر بە قیست بوو: دروستکردنی خشتەی قیستەکان بە وردبینی تەواو (بەپێی ژمارەی مانگ یان بڕی دیاریکراوی مانگانە)
            let installment_id = null;
            if (sale_type === 'installment') {
                const {
                    cash_price = subtotal,
                    installment_price = final_total,
                    down_payment = cleanPaid,
                    calculation_mode = 'by_months', // 'by_months' | 'by_monthly_amount'
                    months_count = 6,
                    monthly_payment: requestedMonthly = 0,
                    first_due_date,
                    start_date = new Date().toISOString().slice(0, 10)
                } = installment_data || {};

                const cleanInstPrice = Number(installment_price) || final_total;
                const cleanDown = Math.max(0, Number(down_payment) || 0);
                const remaining_balance = Math.max(0, Math.round((cleanInstPrice - cleanDown) * 100) / 100);
                const profit_amount = Math.max(0, Math.round((cleanInstPrice - Number(cash_price)) * 100) / 100);

                // هەژمارکردنی بڕی مانگانە و ژمارەی مانگەکان بە وردی
                const scheduleAmounts: number[] = [];
                let finalMonthsCount = Math.max(1, Number(months_count) || 1);
                let displayMonthly = 0;

                if (remaining_balance > 0) {
                    if (calculation_mode === 'by_monthly_amount' && Number(requestedMonthly) > 0) {
                        const fixedMonthly = Math.round(Number(requestedMonthly) * 100) / 100;
                        displayMonthly = Math.min(fixedMonthly, remaining_balance);
                        let left = remaining_balance;
                        let safety = 0;
                        while (left > 0.009 && safety < 60) {
                            const chunk = left > fixedMonthly ? fixedMonthly : Math.round(left * 100) / 100;
                            scheduleAmounts.push(chunk);
                            left = Math.round((left - chunk) * 100) / 100;
                            safety++;
                        }
                        if (left > 0.009 && scheduleAmounts.length > 0) {
                            scheduleAmounts[scheduleAmounts.length - 1] = Math.round((scheduleAmounts[scheduleAmounts.length - 1] + left) * 100) / 100;
                        }
                        finalMonthsCount = scheduleAmounts.length;
                    } else {
                        finalMonthsCount = Math.max(1, Math.min(60, Number(months_count) || 6));
                        const baseMonthly = Math.floor(remaining_balance / finalMonthsCount);
                        displayMonthly = Math.round((remaining_balance / finalMonthsCount) * 100) / 100;
                        let allocated = 0;
                        for (let i = 1; i <= finalMonthsCount; i++) {
                            const amt = i === finalMonthsCount
                                ? Math.round((remaining_balance - allocated) * 100) / 100
                                : baseMonthly;
                            allocated = Math.round((allocated + amt) * 100) / 100;
                            scheduleAmounts.push(amt);
                        }
                    }
                } else {
                    finalMonthsCount = 0;
                    displayMonthly = 0;
                }

                // دیاریکردنی بەرواری یەکەم قیست (ئەگەر دیاری نەکرابێت: ١ مانگ دوای start_date)
                const baseParts = String(first_due_date || start_date).split('-').map(Number);
                const baseYear = baseParts[0] || new Date().getFullYear();
                const baseMonth = (baseParts[1] || (new Date().getMonth() + 1)) - 1;
                const baseDay = baseParts[2] || new Date().getDate();
                const monthOffsetStart = first_due_date ? 0 : 1;

                const phoneItemId = items.find((it: any) => it.phone_item_id)?.phone_item_id || null;

                const instStmt = db.prepare(`
                    INSERT INTO installments (
                        sale_id, customer_id, phone_item_id, cash_price, installment_price,
                        profit_amount, down_payment, remaining_balance, months_count,
                        monthly_payment, start_date, due_day_of_month, status, notes
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `);

                const instStatus = remaining_balance <= 0 ? 'completed' : 'active';
                const instResult = instStmt.run(
                    sale_id, customer_id, phoneItemId, Number(cash_price), cleanInstPrice,
                    profit_amount, cleanDown, remaining_balance, finalMonthsCount,
                    displayMonthly, start_date, baseDay, instStatus, notes || null
                );

                installment_id = Number(instResult.lastInsertRowid);

                // دروستکردنی خشتەی بەروار و بڕی هەر مانگێک بە Clamped Date
                if (scheduleAmounts.length > 0) {
                    const paymentStmt = db.prepare(`
                        INSERT INTO installment_payments (
                            installment_id, installment_number, due_date, amount, status
                        ) VALUES (?, ?, ?, ?, 'pending')
                    `);

                    for (let i = 0; i < scheduleAmounts.length; i++) {
                        const targetMonthTotal = baseMonth + monthOffsetStart + i;
                        const targetYear = baseYear + Math.floor(targetMonthTotal / 12);
                        const targetMonth = targetMonthTotal % 12;
                        const maxDayInTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
                        const clampedDay = Math.min(baseDay, maxDayInTargetMonth);
                        const dueDateStr = `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;

                        paymentStmt.run(installment_id, i + 1, dueDateStr, scheduleAmounts[i]);
                    }
                }
            }

            // ٤. ئەگەر بە قەرز بوو: تۆمارکردن لە خشتەی قەرز لەگەڵ بەرواری دانەوە (due_date)
            if (sale_type === 'debt' && remaining_amount > 0) {
                db.prepare(`
                    INSERT INTO debts (
                        sale_id, customer_id, total_debt, paid_amount, remaining_amount, due_date, status, notes
                    ) VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
                `).run(sale_id, customer_id, final_total, cleanPaid, remaining_amount, debt_due_date || null, notes || null);
            }

            return { sale_id, invoice_no, final_total, installment_id };
        });

        const result = createSaleTx();

        // وەرگرتنی ناوی کڕیار بۆ لۆگی ئەرشیف
        let customerName = 'کڕیاری دەستی (کاش)';
        if (customer_id) {
            const cust = db.prepare('SELECT full_name FROM customers WHERE id = ?').get(customer_id) as any;
            if (cust) customerName = cust.full_name;
        }

        // ئەرشیفکردنی فرۆشتنەکە
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'SALE',
            module: 'SALES',
            recordId: String(result.sale_id),
            description: `پسوولەی (${result.invoice_no}) بە بڕی ($${result.final_total}) بە شێوازی [${sale_type}] بۆ کڕیار (${customerName}) بڕدرا.`,
            newValues: { invoice_no: result.invoice_no, sale_type, total: result.final_total, paid: cleanPaid, items_count: items.length },
            ipAddress: req.ip
        });

        res.status(201).json({
            success: true,
            message: 'پسوولەی فرۆشتن بە سەرکەوتوویی تۆمارکرا.',
            sale_id: result.sale_id,
            invoice_no: result.invoice_no
        });
    } catch (err: any) {
        res.status(400).json({ success: false, message: err.message || 'هەڵە لە ئەنجامدانی فرۆشتن.' });
    }
});

/**
 * لیستی پسوولەکانی فرۆشتن لەگەڵ فلتەر
 */
router.get('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const { sale_type, customer_id, start_date, end_date, search } = req.query;

        let query = `
            SELECT s.*, c.full_name as customer_name, c.phone as customer_phone, u.name as cashier_name,
                   (SELECT COUNT(*) FROM sale_items WHERE sale_id = s.id) as items_count
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            LEFT JOIN users u ON s.cashier_id = u.id
            WHERE 1=1
        `;
        const params: any[] = [];

        if (sale_type) {
            query += ` AND s.sale_type = ?`;
            params.push(sale_type);
        }

        if (customer_id) {
            query += ` AND s.customer_id = ?`;
            params.push(Number(customer_id));
        }

        if (start_date) {
            query += ` AND date(s.created_at) >= date(?)`;
            params.push(start_date);
        }

        if (end_date) {
            query += ` AND date(s.created_at) <= date(?)`;
            params.push(end_date);
        }

        if (search) {
            query += ` AND (s.invoice_no LIKE ? OR c.full_name LIKE ? OR c.phone LIKE ? OR EXISTS (SELECT 1 FROM sale_items si WHERE si.sale_id = s.id AND (si.imei LIKE ? OR si.item_name LIKE ?)))`;
            const s = `%${search}%`;
            params.push(s, s, s, s, s);
        }

        query += ` ORDER BY s.id DESC LIMIT 200`;

        const sales = db.prepare(query).all(...params);
        res.json({ success: true, sales });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی پسوولەکان: ' + err.message });
    }
});

/**
 * بینینی وردەکاری یەک پسوولە بۆ چاپکردن (Print Invoice)
 */
router.get('/:id', authenticateToken, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        const sale = db.prepare(`
            SELECT s.*, c.full_name as customer_name, c.phone as customer_phone, c.address as customer_address,
                   c.guarantor_name, c.guarantor_phone, u.name as cashier_name
            FROM sales s
            LEFT JOIN customers c ON s.customer_id = c.id
            LEFT JOIN users u ON s.cashier_id = u.id
            WHERE s.id = ?
        `).get(id) as any;

        if (!sale) {
            return res.status(404).json({ success: false, message: 'پسوولەکە نەدۆزرایەوە.' });
        }

        const items = db.prepare(`
            SELECT si.*, p.brand, p.model, p.type as product_type
            FROM sale_items si
            JOIN products p ON si.product_id = p.id
            WHERE si.sale_id = ?
        `).all(id);

        let installment = null;
        let installment_payments: any[] = [];
        if (sale.sale_type === 'installment') {
            installment = db.prepare('SELECT * FROM installments WHERE sale_id = ?').get(id) as any;
            if (installment) {
                installment_payments = db.prepare('SELECT * FROM installment_payments WHERE installment_id = ? ORDER BY installment_number ASC').all(installment.id);
            }
        }

        let debt = null;
        if (sale.sale_type === 'debt') {
            debt = db.prepare('SELECT * FROM debts WHERE sale_id = ?').get(id) as any;
        }

        // ڕێکخستنەکانی دوکان بۆ سەر وەصڵ
        const settingsRows = db.prepare('SELECT key, value FROM settings').all() as any[];
        const settings: any = {};
        for (const s of settingsRows) {
            settings[s.key] = s.value;
        }

        res.json({
            success: true,
            sale,
            items,
            installment,
            installment_payments,
            debt,
            settings
        });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی پسوولە: ' + err.message });
    }
});

/**
 * گەڕاندنەوە و هەڵوەشاندنەوەی پسوولە (Cancel / Return Sale - Admin Only)
 * کاڵاکان و ئامێرەکانی IMEI دەگەڕێنێتەوە ناو کۆگا و قەرز/قیستی پەیوەندیدار هەڵدەوەشێنێتەوە
 */
router.post('/:id/cancel', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const { reason } = req.body || {};

        const sale = db.prepare('SELECT * FROM sales WHERE id = ?').get(id) as any;
        if (!sale) {
            return res.status(404).json({ success: false, message: 'پسوولەکە نەدۆزرایەوە.' });
        }

        if (sale.status === 'cancelled') {
            return res.status(400).json({ success: false, message: 'ئەم پسوولەیە پێشتر هەڵوەشێنراوەتەوە.' });
        }

        const items = db.prepare('SELECT * FROM sale_items WHERE sale_id = ?').all(id) as any[];

        const cancelTx = db.transaction(() => {
            // ١. گەڕاندنەوەی کاڵاکان و ئامێرەکانی مۆبایل بۆ کۆگا
            for (const item of items) {
                if (item.phone_item_id) {
                    db.prepare("UPDATE phone_items SET status = 'in_stock' WHERE id = ?").run(item.phone_item_id);
                }
                db.prepare(`
                    UPDATE products
                    SET stock_quantity = stock_quantity + ?, updated_at = datetime('now', 'localtime')
                    WHERE id = ?
                `).run(item.quantity, item.product_id);
            }

            // ٢. هەڵوەشاندنەوەی گرێبەستی قیست ئەگەر هەبێت
            if (sale.sale_type === 'installment') {
                db.prepare("UPDATE installments SET status = 'cancelled', remaining_balance = 0 WHERE sale_id = ?").run(id);
            }

            // ٣. سفرکردنەوەی قەرز ئەگەر هەبێت
            if (sale.sale_type === 'debt') {
                db.prepare("UPDATE debts SET status = 'completed', remaining_amount = 0 WHERE sale_id = ?").run(id);
            }

            // ٤. گۆڕینی باری پسوولە بۆ هەڵوەشێنراو
            const cancelNote = reason ? `هەڵوەشێنراوە: ${reason}` : 'هەڵوەشێنراوە (گەڕانەوە بۆ کۆگا)';
            db.prepare("UPDATE sales SET status = 'cancelled', remaining_amount = 0, notes = ? WHERE id = ?").run(cancelNote, id);
        });

        cancelTx();

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'DELETE',
            module: 'SALES',
            recordId: String(id),
            description: `پسوولەی (${sale.invoice_no}) بە بڕی ($${sale.final_total}) هەڵوەشێنرایەوە و کاڵاکان گەڕێندرانەوە کۆگا. هۆکار: ${reason || 'دیاری نەکراوە'}`,
            oldValues: sale,
            newValues: { status: 'cancelled', reason },
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'پسوولەکە بە سەرکەوتوویی هەڵوەشێنرایەوە و کاڵاکان گەڕێندرانەوە کۆگا.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە هەڵوەشاندنەوەی پسوولە: ' + err.message });
    }
});

export default router;
