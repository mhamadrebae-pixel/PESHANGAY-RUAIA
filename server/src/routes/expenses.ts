import { Router, Request, Response } from 'express';
import { db, logActivity } from '../db/database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

/**
 * لیستی خەرجییەکان (Expenses List)
 */
router.get('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const { category, start_date, end_date } = req.query;

        let query = `
            SELECT e.*, u.name as cashier_name
            FROM expenses e
            LEFT JOIN users u ON e.cashier_id = u.id
            WHERE 1=1
        `;
        const params: any[] = [];

        if (category) {
            query += ` AND e.category = ?`;
            params.push(category);
        }

        if (start_date) {
            query += ` AND date(e.expense_date) >= date(?)`;
            params.push(start_date);
        }

        if (end_date) {
            query += ` AND date(e.expense_date) <= date(?)`;
            params.push(end_date);
        }

        query += ` ORDER BY e.id DESC`;

        const expenses = db.prepare(query).all(...params);
        res.json({ success: true, expenses });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی خەرجییەکان: ' + err.message });
    }
});

/**
 * زیادکردنی خەرجی نوێ (Add Expense)
 */
router.post('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const { title, category, amount_usd = 0, amount_iqd = 0, notes } = req.body;

        if (!title || !category || (Number(amount_usd) <= 0 && Number(amount_iqd) <= 0)) {
            return res.status(400).json({ success: false, message: 'تکایە ناونیشان و پۆلێن و بڕی خەرجی بە دروستی بنووسە.' });
        }

        const stmt = db.prepare(`
            INSERT INTO expenses (title, category, amount_usd, amount_iqd, cashier_id, notes)
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(title, category, amount_usd, amount_iqd, req.user!.id, notes || null);
        const newId = result.lastInsertRowid;

        // ئەرشیف
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'EXPENSES',
            recordId: String(newId),
            description: `خەرجی نوێ بە ناوی (${title}) تۆمارکرا بە بڕی ($${amount_usd} / IQD ${amount_iqd}).`,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.status(201).json({ success: true, message: 'خەرجییەکە بە سەرکەوتوویی زیادکرا.', expenseId: newId });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە زیادکردنی خەرجی: ' + err.message });
    }
});

/**
 * سڕینەوەی خەرجی (تەنها ئەدمین)
 */
router.delete('/:id', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as any;

        if (!expense) {
            return res.status(404).json({ success: false, message: 'خەرجییەکە نەدۆزرایەوە.' });
        }

        db.prepare('DELETE FROM expenses WHERE id = ?').run(id);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'DELETE',
            module: 'EXPENSES',
            recordId: String(id),
            description: `سڕینەوەی خەرجی (${expense.title}) بە بڕی ($${expense.amount_usd}).`,
            oldValues: expense,
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'خەرجییەکە سڕایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە سڕینەوەی خەرجی: ' + err.message });
    }
});

export default router;
