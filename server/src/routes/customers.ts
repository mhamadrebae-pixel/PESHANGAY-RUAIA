import { Router, Request, Response } from 'express';
import { db, logActivity } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

/**
 * لیستی هەموو کڕیاران لەگەڵ پوختەی قەرز و قیستەکانیان
 */
router.get('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const { search } = req.query;
        let query = `
            SELECT c.*,
                COALESCE((SELECT SUM(remaining_amount) FROM debts WHERE customer_id = c.id AND status = 'active'), 0) as total_debt,
                COALESCE((SELECT COUNT(*) FROM installments WHERE customer_id = c.id AND status = 'active'), 0) as active_installments_count
            FROM customers c
        `;
        const params: any[] = [];

        if (search) {
            query += ` WHERE c.full_name LIKE ? OR c.phone LIKE ? OR c.national_id LIKE ? OR c.guarantor_name LIKE ?`;
            const s = `%${search}%`;
            params.push(s, s, s, s);
        }

        query += ` ORDER BY c.id DESC`;

        const customers = db.prepare(query).all(...params);
        res.json({ success: true, customers });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی کڕیاران: ' + err.message });
    }
});

/**
 * بینینی وردەکاری تاکە کڕیارێک لەگەڵ مێژووی قیست، قەرز، و فرۆشتنەکان
 */
router.get('/:id', authenticateToken, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as any;

        if (!customer) {
            return res.status(404).json({ success: false, message: 'کڕیار نەدۆزرایەوە.' });
        }

        const sales = db.prepare('SELECT * FROM sales WHERE customer_id = ? ORDER BY id DESC').all(id);
        const debts = db.prepare('SELECT * FROM debts WHERE customer_id = ? ORDER BY id DESC').all(id);
        const installments = db.prepare(`
            SELECT i.*, p.name as product_name, pi.imei_1
            FROM installments i
            LEFT JOIN phone_items pi ON i.phone_item_id = pi.id
            LEFT JOIN products p ON pi.product_id = p.id
            WHERE i.customer_id = ?
            ORDER BY i.id DESC
        `).all(id);

        res.json({ success: true, customer, sales, debts, installments });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی زانیاری کڕیار: ' + err.message });
    }
});

/**
 * تۆمارکردنی کڕیاری نوێ لەگەڵ زانیاری کەفیل بۆ قیست و قەرز
 */
router.post('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const {
            full_name, phone, alternate_phone, national_id, address,
            guarantor_name, guarantor_phone, guarantor_national_id, guarantor_address, notes
        } = req.body;

        if (!full_name || !phone) {
            return res.status(400).json({ success: false, message: 'ناوی تەواو و ژمارەی تەلەفۆن پێویستن.' });
        }

        const stmt = db.prepare(`
            INSERT INTO customers (
                full_name, phone, alternate_phone, national_id, address,
                guarantor_name, guarantor_phone, guarantor_national_id, guarantor_address, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(
            full_name, phone, alternate_phone || null, national_id || null, address || null,
            guarantor_name || null, guarantor_phone || null, guarantor_national_id || null, guarantor_address || null, notes || null
        );

        const newId = result.lastInsertRowid;

        // ئەرشیف
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'CUSTOMERS',
            recordId: String(newId),
            description: `کڕیاری نوێ بە ناوی (${full_name}) و مۆبایلی (${phone}) تۆمارکرا. کەفیل: (${guarantor_name || 'نییە'})`,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.status(201).json({ success: true, message: 'کڕیارەکە بە سەرکەوتوویی زیادکرا.', customerId: newId });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە زیادکردنی کڕیار: ' + err.message });
    }
});

/**
 * دەستکاریکردنی زانیاری کڕیار یان کەفیل
 */
router.put('/:id', authenticateToken, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const oldCustomer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id) as any;

        if (!oldCustomer) {
            return res.status(404).json({ success: false, message: 'کڕیار نەدۆزرایەوە.' });
        }

        const {
            full_name, phone, alternate_phone, national_id, address,
            guarantor_name, guarantor_phone, guarantor_national_id, guarantor_address, notes
        } = req.body;

        const stmt = db.prepare(`
            UPDATE customers SET
                full_name = ?, phone = ?, alternate_phone = ?, national_id = ?, address = ?,
                guarantor_name = ?, guarantor_phone = ?, guarantor_national_id = ?, guarantor_address = ?, notes = ?
            WHERE id = ?
        `);

        stmt.run(
            full_name, phone, alternate_phone || null, national_id || null, address || null,
            guarantor_name || null, guarantor_phone || null, guarantor_national_id || null, guarantor_address || null, notes || null,
            id
        );

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'UPDATE',
            module: 'CUSTOMERS',
            recordId: String(id),
            description: `دەستکاری زانیاری کڕیار (${full_name}) کرا.`,
            oldValues: oldCustomer,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'زانیاری کڕیار بە سەرکەوتوویی نوێکرایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە دەستکاریکردنی کڕیار: ' + err.message });
    }
});

export default router;
