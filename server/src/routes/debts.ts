import { Router, Request, Response } from 'express';
import { db, logActivity } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

/**
 * لیستی هەموو قەرزەکان لەگەڵ گەڕان و فلتەر
 */
router.get('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const { status = 'active', search } = req.query;

        let query = `
            SELECT d.*, c.full_name as customer_name, c.phone as customer_phone, s.invoice_no
            FROM debts d
            JOIN customers c ON d.customer_id = c.id
            JOIN sales s ON d.sale_id = s.id
            WHERE s.status != 'cancelled'
        `;
        const params: any[] = [];

        if (status) {
            query += ` AND d.status = ?`;
            params.push(status);
        }

        if (search) {
            query += ` AND (c.full_name LIKE ? OR c.phone LIKE ? OR s.invoice_no LIKE ?)`;
            const s = `%${search}%`;
            params.push(s, s, s);
        }

        query += ` ORDER BY d.id DESC`;

        const debts = db.prepare(query).all(...params);
        res.json({ success: true, debts });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی قەرزەکان: ' + err.message });
    }
});

/**
 * دانەوەی قەرز (تەواو یان بەشەکی)
 */
router.post('/:id/pay', authenticateToken, (req: Request, res: Response) => {
    try {
        const debtId = Number(req.params.id);
        const { amount, currency = 'USD', notes } = req.body;

        if (!amount || Number(amount) <= 0) {
            return res.status(400).json({ success: false, message: 'تکایە بڕی پارەی دانراو بە دروستی بنووسە.' });
        }

        const debt = db.prepare(`
            SELECT d.*, c.full_name as customer_name 
            FROM debts d 
            JOIN customers c ON d.customer_id = c.id 
            WHERE d.id = ?
        `).get(debtId) as any;

        if (!debt) {
            return res.status(404).json({ success: false, message: 'قەرزەکە نەدۆزرایەوە.' });
        }

        if (debt.status === 'completed' || debt.remaining_amount <= 0) {
            return res.status(400).json({ success: false, message: 'ئەم قەرزە پێشتر بە تەواوی دراوەتەوە.' });
        }

        const payAmount = Number(amount);
        if (payAmount > debt.remaining_amount) {
            return res.status(400).json({
                success: false,
                message: `ناتوانرێت بڕی پارەی دانراو ($${payAmount}) زیاتر بێت لە قەرزی ماوە ($${debt.remaining_amount}).`
            });
        }

        const payTx = db.transaction(() => {
            // تۆمارکردنی وەسڵی پارەدانی قەرز
            db.prepare(`
                INSERT INTO debt_payments (debt_id, amount, currency, cashier_id, notes)
                VALUES (?, ?, ?, ?, ?)
            `).run(debtId, payAmount, currency, req.user!.id, notes || null);

            // نوێکردنەوەی قەرز
            const newPaid = debt.paid_amount + payAmount;
            const newRemaining = Math.max(0, debt.total_debt - newPaid);
            const newStatus = newRemaining <= 0 ? 'completed' : 'active';

            db.prepare(`
                UPDATE debts 
                SET paid_amount = ?, remaining_amount = ?, status = ?
                WHERE id = ?
            `).run(newPaid, newRemaining, newStatus, debtId);

            // نوێکردنەوەی پسوولەی فرۆشتنەکە
            db.prepare(`
                UPDATE sales 
                SET paid_amount = paid_amount + ?, remaining_amount = ?, status = ?
                WHERE id = ?
            `).run(payAmount, newRemaining, newStatus === 'completed' ? 'completed' : 'debt_active', debt.sale_id);

            return { newRemaining, newStatus };
        });

        const result = payTx();

        // ئەرشیف
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'PAYMENT',
            module: 'DEBTS',
            recordId: String(debtId),
            description: `وەرگرتنەوەی بڕی ($${payAmount}) لە قەرزی کڕیار (${debt.customer_name}). بڕی ماوە: $${result.newRemaining}`,
            newValues: { paid: payAmount, remaining: result.newRemaining },
            ipAddress: req.ip
        });

        res.json({
            success: true,
            message: 'پارەی قەرزەکە بە سەرکەوتوویی تۆمارکرا.',
            remaining_amount: result.newRemaining,
            is_completed: result.newStatus === 'completed'
        });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە دانەوەی قەرز: ' + err.message });
    }
});

/**
 * مێژووی پارەدانەکانی قەرزێک (Debt Payment History)
 */
router.get('/:id/payments', authenticateToken, (req: Request, res: Response) => {
    try {
        const debtId = Number(req.params.id);
        const payments = db.prepare(`
            SELECT dp.*, u.name as cashier_name
            FROM debt_payments dp
            LEFT JOIN users u ON dp.cashier_id = u.id
            WHERE dp.debt_id = ?
            ORDER BY dp.id DESC
        `).all(debtId);
        res.json({ success: true, payments });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی مێژووی پارەدان: ' + err.message });
    }
});

/**
 * گۆڕینی بەرواری دانەوەی قەرز (Update Debt Due Date)
 */
router.patch('/:id/due-date', authenticateToken, (req: Request, res: Response) => {
    try {
        const debtId = Number(req.params.id);
        const { due_date } = req.body;
        const debt = db.prepare('SELECT * FROM debts WHERE id = ?').get(debtId) as any;
        if (!debt) {
            return res.status(404).json({ success: false, message: 'قەرزەکە نەدۆزرایەوە.' });
        }

        db.prepare('UPDATE debts SET due_date = ? WHERE id = ?').run(due_date || null, debtId);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'UPDATE',
            module: 'DEBTS',
            recordId: String(debtId),
            description: `بەرواری دانەوەی قەرز گۆڕدرا بۆ (${due_date || 'بێ بەروار'}).`,
            oldValues: { due_date: debt.due_date },
            newValues: { due_date },
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'بەرواری دانەوەی قەرز نوێکرایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە گۆڕینی بەرواری قەرز: ' + err.message });
    }
});

export default router;
