import { Router, Request, Response } from 'express';
import { db } from '../db/database.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

/**
 * وەرگرتنی تەواوی لۆگەکان و ئەرشیفی چالاکییەکانی سیستەم (Audit Logs Archive)
 */
router.get('/', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    try {
        const { module, action, user_id, start_date, end_date, search, limit = 100, page = 1 } = req.query;

        let query = `SELECT * FROM audit_logs WHERE 1=1`;
        const params: any[] = [];

        if (module) {
            query += ` AND module = ?`;
            params.push(module);
        }

        if (action) {
            query += ` AND action = ?`;
            params.push(action);
        }

        if (user_id) {
            query += ` AND user_id = ?`;
            params.push(Number(user_id));
        }

        if (start_date) {
            query += ` AND date(created_at) >= date(?)`;
            params.push(start_date);
        }

        if (end_date) {
            query += ` AND date(created_at) <= date(?)`;
            params.push(end_date);
        }

        if (search) {
            query += ` AND (description LIKE ? OR user_name LIKE ? OR record_id LIKE ?)`;
            const s = `%${search}%`;
            params.push(s, s, s);
        }

        const whereClause = query.replace('SELECT * FROM audit_logs ', '');
        const totalCount = db.prepare(`SELECT COUNT(*) as total FROM audit_logs ${whereClause}`).get(...params) as { total: number };

        const offset = (Number(page) - 1) * Number(limit);
        query += ` ORDER BY id DESC LIMIT ? OFFSET ?`;
        params.push(Number(limit), offset);

        const logs = db.prepare(query).all(...params);

        res.json({
            success: true,
            logs,
            pagination: {
                total: totalCount.total,
                page: Number(page),
                limit: Number(limit)
            }
        });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی ئەرشیف: ' + err.message });
    }
});

export default router;
