import { Router, Request, Response } from 'express';
import { db, logActivity } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

/**
 * لیستی دابینکەران و کۆمپانیاکان (Suppliers List)
 */
router.get('/', authenticateToken, (_req: Request, res: Response) => {
    try {
        const suppliers = db.prepare('SELECT * FROM suppliers ORDER BY id DESC').all();
        res.json({ success: true, suppliers });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی دابینکەران: ' + err.message });
    }
});

/**
 * زیادکردنی دابینکەری نوێ
 */
router.post('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const { company_name, contact_person, phone, address, notes } = req.body;

        if (!company_name) {
            return res.status(400).json({ success: false, message: 'ناوی کۆمپانیا یان دابینکەر پێویستە.' });
        }

        const stmt = db.prepare(`
            INSERT INTO suppliers (company_name, contact_person, phone, address, notes)
            VALUES (?, ?, ?, ?, ?)
        `);

        const result = stmt.run(company_name, contact_person || null, phone || null, address || null, notes || null);
        const newId = result.lastInsertRowid;

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'SUPPLIERS',
            recordId: String(newId),
            description: `دابینکەری نوێ بە ناوی (${company_name}) زیادکرا.`,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.status(201).json({ success: true, message: 'دابینکەر بە سەرکەوتوویی زیادکرا.', supplierId: newId });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە زیادکردنی دابینکەر: ' + err.message });
    }
});

/**
 * تۆمارکردنی پسوولەی کڕینی کۆگا لە دابینکەر (Purchase Order / Stock Restock)
 */
router.post('/purchases', authenticateToken, (req: Request, res: Response) => {
    try {
        const { supplier_id, invoice_no, total_cost, paid_cost = 0, currency = 'USD', items, notes } = req.body;

        if (!items || !items.length || Number(total_cost) <= 0) {
            return res.status(400).json({ success: false, message: 'تکایە کاڵاکان و تێچووی گشتی دیاری بکە.' });
        }

        const remaining_debt = Math.max(0, Number(total_cost) - Number(paid_cost));

        const purchaseTx = db.transaction(() => {
            const purchaseStmt = db.prepare(`
                INSERT INTO purchases (invoice_no, supplier_id, total_cost, paid_cost, remaining_debt, currency, cashier_id, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `);

            const result = purchaseStmt.run(
                invoice_no || null, supplier_id || null, total_cost, paid_cost, remaining_debt, currency, req.user!.id, notes || null
            );

            const purchase_id = Number(result.lastInsertRowid);

            const itemStmt = db.prepare(`
                INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, total_cost)
                VALUES (?, ?, ?, ?, ?)
            `);

            // نوێکردنەوەی عەدەدی کۆگا و نرخی کڕین
            for (const it of items) {
                itemStmt.run(purchase_id, it.product_id, it.quantity, it.unit_cost, it.unit_cost * it.quantity);

                db.prepare(`
                    UPDATE products 
                    SET stock_quantity = stock_quantity + ?,
                        cost_price_usd = ?,
                        updated_at = datetime('now', 'localtime')
                    WHERE id = ?
                `).run(it.quantity, it.unit_cost, it.product_id);
            }

            // ئەگەر قەرز مابێتەوە لەسەرمان بۆ دابینکەر، باڵانسەکەی زیاد بکە
            if (supplier_id && remaining_debt > 0) {
                if (currency === 'USD') {
                    db.prepare('UPDATE suppliers SET balance_debt_usd = balance_debt_usd + ? WHERE id = ?').run(remaining_debt, supplier_id);
                } else {
                    db.prepare('UPDATE suppliers SET balance_debt_iqd = balance_debt_iqd + ? WHERE id = ?').run(remaining_debt, supplier_id);
                }
            }

            return purchase_id;
        });

        const purchaseId = purchaseTx();

        // ئەرشیف
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'PURCHASES',
            recordId: String(purchaseId),
            description: `پسوولەی کڕینی کاڵا بۆ کۆگا بە بڕی ($${total_cost}) تۆمارکرا. ژمارەی کاڵا: ${items.length}`,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.status(201).json({ success: true, message: 'کڕینی کاڵاکان بە سەرکەوتوویی تۆمارکرا و کۆگا نوێکرایەوە.', purchaseId });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە تۆمارکردنی کڕین: ' + err.message });
    }
});

/**
 * لیستی پسوولەکانی کڕینی کۆگا (Purchases History)
 */
router.get('/purchases', authenticateToken, (_req: Request, res: Response) => {
    try {
        const purchases = db.prepare(`
            SELECT p.*, s.company_name as supplier_name, u.name as cashier_name,
                   (SELECT COUNT(*) FROM purchase_items WHERE purchase_id = p.id) as items_count
            FROM purchases p
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            LEFT JOIN users u ON p.cashier_id = u.id
            ORDER BY p.id DESC LIMIT 100
        `).all();
        res.json({ success: true, purchases });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی لیستی کڕینەکان: ' + err.message });
    }
});

/**
 * دەستکاریکردنی زانیاری دابینکەر (Update Supplier)
 */
router.put('/:id', authenticateToken, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const existing = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id) as any;
        if (!existing) {
            return res.status(404).json({ success: false, message: 'دابینکەر نەدۆزرایەوە.' });
        }

        const { company_name, contact_person, phone, address, notes } = req.body;
        db.prepare(`
            UPDATE suppliers SET company_name = ?, contact_person = ?, phone = ?, address = ?, notes = ?
            WHERE id = ?
        `).run(company_name || existing.company_name, contact_person || null, phone || null, address || null, notes || null, id);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'UPDATE',
            module: 'SUPPLIERS',
            recordId: String(id),
            description: `زانیاری دابینکەر (${company_name || existing.company_name}) نوێکرایەوە.`,
            oldValues: existing,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'زانیاری دابینکەر نوێکرایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە نوێکردنەوەی دابینکەر: ' + err.message });
    }
});

/**
 * دانەوەی قەرزی دابینکەر (Pay Supplier Debt)
 */
router.post('/:id/pay', authenticateToken, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const { amount, currency = 'USD', notes } = req.body;
        const payAmount = Number(amount);

        if (!payAmount || payAmount <= 0) {
            return res.status(400).json({ success: false, message: 'تکایە بڕی پارەی دروست بنووسە.' });
        }

        const supplier = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id) as any;
        if (!supplier) {
            return res.status(404).json({ success: false, message: 'دابینکەر نەدۆزرایەوە.' });
        }

        if (currency === 'USD') {
            db.prepare('UPDATE suppliers SET balance_debt_usd = MAX(0, balance_debt_usd - ?) WHERE id = ?').run(payAmount, id);
        } else {
            db.prepare('UPDATE suppliers SET balance_debt_iqd = MAX(0, balance_debt_iqd - ?) WHERE id = ?').run(payAmount, id);
        }

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'PAYMENT',
            module: 'SUPPLIERS',
            recordId: String(id),
            description: `بڕی (${payAmount} ${currency}) قەرزی کۆمپانیای (${supplier.company_name}) درایەوە. ${notes ? 'تێبینی: ' + notes : ''}`,
            newValues: { supplier_id: id, amount: payAmount, currency, notes },
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'دانەوەی قەرزی دابینکەر بە سەرکەوتوویی تۆمارکرا.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە دانەوەی قەرزی دابینکەر: ' + err.message });
    }
});

export default router;
