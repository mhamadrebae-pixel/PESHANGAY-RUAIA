import { Router, Request, Response } from 'express';
import { db, logActivity } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

/**
 * لیستی هەموو قیستەکان لەگەڵ دۆخ و کاتی دانەوەیان (بە هەژمارکردنی پارەدانی بەشەکی)
 */
router.get('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const { status, search } = req.query;

        let query = `
            SELECT i.*, 
                   c.full_name as customer_name, c.phone as customer_phone, c.guarantor_name, c.guarantor_phone,
                   COALESCE(p.name, (SELECT item_name FROM sale_items WHERE sale_id = i.sale_id LIMIT 1)) as product_name,
                   pi.imei_1,
                   (
                       SELECT due_date FROM installment_payments 
                       WHERE installment_id = i.id AND status IN ('pending', 'partially_paid')
                       ORDER BY installment_number ASC LIMIT 1
                   ) as next_due_date,
                   (
                       SELECT COUNT(*) FROM installment_payments 
                       WHERE installment_id = i.id AND status IN ('pending', 'partially_paid') AND date(due_date) < date('now', 'localtime')
                   ) as overdue_count,
                   (
                       SELECT COUNT(*) FROM installment_payments
                       WHERE installment_id = i.id AND status = 'paid'
                   ) as paid_months_count
            FROM installments i
            JOIN customers c ON i.customer_id = c.id
            LEFT JOIN phone_items pi ON i.phone_item_id = pi.id
            LEFT JOIN products p ON pi.product_id = p.id
            WHERE i.status != 'cancelled'
        `;
        const params: any[] = [];

        if (status === 'overdue') {
            query += ` AND i.status = 'active' AND EXISTS (
                SELECT 1 FROM installment_payments ip
                WHERE ip.installment_id = i.id AND ip.status IN ('pending', 'partially_paid') AND date(ip.due_date) < date('now', 'localtime')
            )`;
        } else if (status) {
            query += ` AND i.status = ?`;
            params.push(status);
        }

        if (search) {
            query += ` AND (c.full_name LIKE ? OR c.phone LIKE ? OR pi.imei_1 LIKE ? OR p.name LIKE ?)`;
            const s = `%${search}%`;
            params.push(s, s, s, s);
        }

        query += ` ORDER BY i.id DESC`;

        const installments = db.prepare(query).all(...params);
        res.json({ success: true, installments });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی قیستەکان: ' + err.message });
    }
});

/**
 * ئاگاداری قیستە نزیکبووەکان و دواکەوتووەکان (Upcoming & Overdue Alerts)
 */
router.get('/alerts', authenticateToken, (_req: Request, res: Response) => {
    try {
        const alerts = db.prepare(`
            SELECT ip.*, i.customer_id, i.remaining_balance,
                   (ip.amount - COALESCE(ip.amount_paid, 0)) as remaining_for_month,
                   c.full_name as customer_name, c.phone as customer_phone,
                   COALESCE(p.name, (SELECT item_name FROM sale_items WHERE sale_id = i.sale_id LIMIT 1)) as product_name,
                   pi.imei_1
            FROM installment_payments ip
            JOIN installments i ON ip.installment_id = i.id
            JOIN customers c ON i.customer_id = c.id
            LEFT JOIN phone_items pi ON i.phone_item_id = pi.id
            LEFT JOIN products p ON pi.product_id = p.id
            WHERE ip.status IN ('pending', 'partially_paid')
              AND date(ip.due_date) <= date('now', 'localtime', '+5 days')
              AND i.status = 'active'
            ORDER BY ip.due_date ASC
        `).all();

        res.json({ success: true, alerts });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی ئاگادارییەکان: ' + err.message });
    }
});

/**
 * بینینی وردەکاری تاکە قیستێک و خشتەی هەموو مانگەکانی
 */
router.get('/:id', authenticateToken, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);

        const installment = db.prepare(`
            SELECT i.*, 
                   c.full_name as customer_name, c.phone as customer_phone, c.address as customer_address,
                   c.guarantor_name, c.guarantor_phone, c.guarantor_address,
                   COALESCE(p.name, (SELECT item_name FROM sale_items WHERE sale_id = i.sale_id LIMIT 1)) as product_name,
                   pi.imei_1, pi.color, pi.storage
            FROM installments i
            JOIN customers c ON i.customer_id = c.id
            LEFT JOIN phone_items pi ON i.phone_item_id = pi.id
            LEFT JOIN products p ON pi.product_id = p.id
            WHERE i.id = ?
        `).get(id) as any;

        if (!installment) {
            return res.status(404).json({ success: false, message: 'قیستەکە نەدۆزرایەوە.' });
        }

        const payments = db.prepare(`
            SELECT ip.*, u.name as cashier_name
            FROM installment_payments ip
            LEFT JOIN users u ON ip.cashier_id = u.id
            WHERE ip.installment_id = ?
            ORDER BY ip.installment_number ASC
        `).all(id);

        res.json({ success: true, installment, payments });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی زانیاری قیست: ' + err.message });
    }
});

/**
 * وەرگرتنی پارەی قیست (پشتیوانی تەواوی پارەدانی بەشەکی + دابەشکردنی زیادە بەسەر مانگەکانی دواتر)
 */
router.post('/payments/:payment_id/pay', authenticateToken, (req: Request, res: Response) => {
    try {
        const paymentId = Number(req.params.payment_id);
        const { amount, notes } = req.body;

        const payment = db.prepare('SELECT * FROM installment_payments WHERE id = ?').get(paymentId) as any;
        if (!payment) {
            return res.status(404).json({ success: false, message: 'ئەم بەشەی قیست نەدۆزرایەوە.' });
        }

        if (payment.status === 'paid') {
            return res.status(400).json({ success: false, message: 'ئەم مانگە پێشتر بە تەواوی دراوەتەوە.' });
        }

        const installment = db.prepare('SELECT * FROM installments WHERE id = ?').get(payment.installment_id) as any;
        if (!installment || installment.status !== 'active') {
            return res.status(400).json({ success: false, message: 'ئەم گرێبەستی قیستە چالاک نییە.' });
        }

        const customer = db.prepare('SELECT full_name FROM customers WHERE id = ?').get(installment.customer_id) as any;
        const monthRemaining = Math.max(0, Math.round((payment.amount - (payment.amount_paid || 0)) * 100) / 100);
        const payAmount = amount !== undefined && Number(amount) > 0 ? Math.round(Number(amount) * 100) / 100 : monthRemaining;

        if (payAmount <= 0) {
            return res.status(400).json({ success: false, message: 'تکایە بڕی پارەی دروست بنووسە.' });
        }

        if (payAmount > installment.remaining_balance + 0.01) {
            return res.status(400).json({
                success: false,
                message: `بڕی وەرگیراو ($${payAmount}) زیاترە لە کۆی گشتی ماوەی گرێبەستەکە ($${installment.remaining_balance}).`
            });
        }

        const payTx = db.transaction(() => {
            // دابەشکردنی پارە بە وردی: سەرەتا لەسەر مانگی هەڵبژێردراو، پاشان ئەگەر زیاد بوو بۆ مانگەکانی دواتر
            const unpaidRows = db.prepare(`
                SELECT * FROM installment_payments
                WHERE installment_id = ? AND status IN ('pending', 'partially_paid')
                ORDER BY CASE WHEN id = ? THEN 0 ELSE 1 END, installment_number ASC
            `).all(installment.id, paymentId) as any[];

            let leftToApply = payAmount;
            for (const row of unpaidRows) {
                if (leftToApply <= 0.009) break;
                const alreadyPaid = Number(row.amount_paid) || 0;
                const dueForRow = Math.max(0, Math.round((row.amount - alreadyPaid) * 100) / 100);
                const applied = Math.min(dueForRow, leftToApply);
                const newPaidForRow = Math.round((alreadyPaid + applied) * 100) / 100;
                const rowStatus = newPaidForRow >= row.amount - 0.009 ? 'paid' : 'partially_paid';

                const mergedNotes = notes
                    ? (row.notes ? `${row.notes} | ${notes}` : notes)
                    : row.notes;

                db.prepare(`
                    UPDATE installment_payments SET
                        status = ?,
                        paid_date = datetime('now', 'localtime'),
                        amount_paid = ?,
                        cashier_id = ?,
                        notes = ?
                    WHERE id = ?
                `).run(rowStatus, newPaidForRow, req.user!.id, mergedNotes || null, row.id);

                leftToApply = Math.round((leftToApply - applied) * 100) / 100;
            }

            // نوێکردنەوەی بڕی ماوەی قیست و پسوولەی سەرەکی
            const newRemaining = Math.max(0, Math.round((installment.remaining_balance - payAmount) * 100) / 100);
            const newStatus = newRemaining <= 0.009 ? 'completed' : 'active';

            if (newStatus === 'completed') {
                db.prepare("UPDATE sales SET status = 'completed', paid_amount = paid_amount + ?, remaining_amount = 0 WHERE id = ?")
                    .run(payAmount, installment.sale_id);
            } else {
                db.prepare('UPDATE sales SET paid_amount = paid_amount + ?, remaining_amount = ? WHERE id = ?')
                    .run(payAmount, newRemaining, installment.sale_id);
            }

            db.prepare('UPDATE installments SET remaining_balance = ?, status = ? WHERE id = ?')
                .run(newStatus === 'completed' ? 0 : newRemaining, newStatus, installment.id);

            return { newRemaining: newStatus === 'completed' ? 0 : newRemaining, newStatus };
        });

        const result = payTx();

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'PAYMENT',
            module: 'INSTALLMENTS',
            recordId: String(paymentId),
            description: `وەرگرتنی پارەی قیستی مانگی (${payment.installment_number}) لە کڕیار (${customer?.full_name}) بە بڕی ($${payAmount}). بڕی گشتی ماوە: $${result.newRemaining}`,
            newValues: { payment_id: paymentId, paid_amount: payAmount, remaining: result.newRemaining },
            ipAddress: req.ip
        });

        res.json({
            success: true,
            message: 'پارەی قیستەکە بە سەرکەوتوویی وەرگیرا.',
            remaining_balance: result.newRemaining,
            is_completed: result.newStatus === 'completed'
        });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی قیست: ' + err.message });
    }
});

/**
 * گۆڕینی بەرواری دانەوەی مانگێکی قیست (Reschedule Installment Due Date)
 */
router.patch('/payments/:payment_id/due-date', authenticateToken, (req: Request, res: Response) => {
    try {
        const paymentId = Number(req.params.payment_id);
        const { due_date } = req.body;
        if (!due_date) {
            return res.status(400).json({ success: false, message: 'تکایە بەرواری نوێ دیاری بکە.' });
        }

        const payment = db.prepare('SELECT * FROM installment_payments WHERE id = ?').get(paymentId) as any;
        if (!payment) {
            return res.status(404).json({ success: false, message: 'ئەم قیستە نەدۆزرایەوە.' });
        }

        db.prepare('UPDATE installment_payments SET due_date = ? WHERE id = ?').run(due_date, paymentId);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'UPDATE',
            module: 'INSTALLMENTS',
            recordId: String(paymentId),
            description: `بەرواری دانەوەی مانگی (${payment.installment_number}) گۆڕدرا لە (${payment.due_date}) بۆ (${due_date}).`,
            oldValues: { due_date: payment.due_date },
            newValues: { due_date },
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'بەرواری دانەوە نوێکرایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە گۆڕینی بەروار: ' + err.message });
    }
});

export default router;
