import { Router, Request, Response } from 'express';
import { db, logActivity } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

/**
 * وەرگرتنی هەموو پۆلێنەکان (Categories)
 */
router.get('/categories', authenticateToken, (_req: Request, res: Response) => {
    const categories = db.prepare('SELECT * FROM categories ORDER BY id ASC').all();
    res.json({ success: true, categories });
});

/**
 * زیادکردنی پۆلێنی نوێ (Add Category)
 */
router.post('/categories', authenticateToken, (req: Request, res: Response) => {
    try {
        const { name_ku, name_en, type = 'accessory' } = req.body;
        if (!name_ku) {
            return res.status(400).json({ success: false, message: 'ناوی پۆلێن بە کوردی پێویستە.' });
        }
        const stmt = db.prepare('INSERT INTO categories (name_ku, name_en, type) VALUES (?, ?, ?)');
        const result = stmt.run(name_ku.trim(), name_en?.trim() || null, type === 'phone' ? 'phone' : 'accessory');

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'INVENTORY',
            recordId: String(result.lastInsertRowid),
            description: `پۆلێنی نوێ بە ناوی (${name_ku}) زیادکرا.`,
            newValues: { name_ku, name_en, type },
            ipAddress: req.ip
        });

        res.status(201).json({ success: true, message: 'پۆلێنی نوێ زیادکرا.', categoryId: result.lastInsertRowid });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە زیادکردنی پۆلێن: ' + err.message });
    }
});

/**
 * وەرگرتنی لیستی کاڵاکان لەگەڵ گەڕان و فلتەر (Products List with Search)
 */
router.get('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const { search, category_id, type, low_stock } = req.query;

        let query = `
            SELECT p.*, c.name_ku as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = 1
        `;
        const params: any[] = [];

        if (search) {
            query += ` AND (p.name LIKE ? OR p.barcode LIKE ? OR p.brand LIKE ? OR p.model LIKE ?)`;
            const s = `%${search}%`;
            params.push(s, s, s, s);
        }

        if (category_id) {
            query += ` AND p.category_id = ?`;
            params.push(Number(category_id));
        }

        if (type) {
            query += ` AND p.type = ?`;
            params.push(type);
        }

        if (low_stock === 'true') {
            query += ` AND p.stock_quantity <= p.min_stock_alert`;
        }

        query += ` ORDER BY p.id DESC`;

        const products = db.prepare(query).all(...params);
        res.json({ success: true, products });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی کاڵاکان: ' + err.message });
    }
});

/**
 * گەڕان بەپێی بارکۆد یان IMEI بۆ بەشی فرۆشتن و بارکۆد سکانەر (Barcode / IMEI Quick Lookup)
 */
router.get('/scan/:code', authenticateToken, (req: Request, res: Response) => {
    try {
        const code = String(req.params.code).trim();

        // سەرەتا پشکنین بۆ مۆبایل بەپێی IMEI
        const phone = db.prepare(`
            SELECT pi.*, p.name as product_name, p.brand, p.model, p.category_id
            FROM phone_items pi
            JOIN products p ON pi.product_id = p.id
            WHERE (pi.imei_1 = ? OR pi.imei_2 = ? OR pi.serial_number = ?)
              AND pi.status = 'in_stock'
        `).get(code, code, code) as any;

        if (phone) {
            return res.json({
                success: true,
                item_type: 'phone',
                item: phone
            });
        }

        // پشکنین بۆ کاڵا بەپێی بارکۆد
        const product = db.prepare(`
            SELECT p.*, c.name_ku as category_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.barcode = ? AND p.is_active = 1
        `).get(code) as any;

        if (product) {
            return res.json({
                success: true,
                item_type: 'accessory',
                item: product
            });
        }

        res.status(404).json({ success: false, message: 'هیچ کاڵایەک یان ئامێرێکی بەردەست بەم کۆدە نەدۆزرایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە سکانکردن: ' + err.message });
    }
});

/**
 * بینینی تاکە کاڵایەک بە وردەکارییەوە
 */
router.get('/:id', authenticateToken, (req: Request, res: Response) => {
    const product = db.prepare(`
        SELECT p.*, c.name_ku as category_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.id = ?
    `).get(req.params.id) as any;

    if (!product) {
        return res.status(404).json({ success: false, message: 'کاڵاکە نەدۆزرایەوە.' });
    }

    // ئەگەر مۆبایل بوو، ئامێرە بەردەستەکانی بهێنە
    let phones: any[] = [];
    if (product.type === 'phone') {
        phones = db.prepare('SELECT * FROM phone_items WHERE product_id = ? ORDER BY id DESC').all(product.id);
    }

    res.json({ success: true, product, phones });
});

/**
 * زیادکردنی کاڵای نوێ (Add Product)
 */
router.post('/', authenticateToken, (req: Request, res: Response) => {
    try {
        const {
            barcode, name, category_id, brand, model, type,
            cost_price_usd, sell_price_usd, cost_price_iqd, sell_price_iqd,
            stock_quantity, min_stock_alert, notes, image_url
        } = req.body;

        if (!name || !type) {
            return res.status(400).json({ success: false, message: 'ناوی کاڵا و جۆری کاڵا پێویستن.' });
        }

        // پشکنینی بارکۆدی دووبارە
        if (barcode) {
            const exists = db.prepare('SELECT id FROM products WHERE barcode = ?').get(barcode);
            if (exists) {
                return res.status(400).json({ success: false, message: 'ئەم بارکۆدە پێشتر بەکارهاتووە.' });
            }
        }

        const stmt = db.prepare(`
            INSERT INTO products (
                barcode, name, category_id, brand, model, type,
                cost_price_usd, sell_price_usd, cost_price_iqd, sell_price_iqd,
                stock_quantity, min_stock_alert, notes, image_url
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        const result = stmt.run(
            barcode || null, name, category_id || null, brand || null, model || null, type,
            cost_price_usd || 0, sell_price_usd || 0, cost_price_iqd || 0, sell_price_iqd || 0,
            stock_quantity || 0, min_stock_alert || 3, notes || null, image_url?.trim() || null
        );

        const newId = result.lastInsertRowid;

        // تۆمار لە ئەرشیف
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'INVENTORY',
            recordId: String(newId),
            description: `کاڵای نوێ بە ناوی (${name}) زیادکرا بە نرخی فرۆشتنی ($${sell_price_usd || 0}).`,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.status(201).json({ success: true, message: 'کاڵاکە بە سەرکەوتوویی زیادکرا.', productId: newId });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە زیادکردنی کاڵا: ' + err.message });
    }
});

/**
 * دەستکاریکردنی کاڵا (Update Product)
 */
router.put('/:id', authenticateToken, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const oldProduct = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as any;

        if (!oldProduct) {
            return res.status(404).json({ success: false, message: 'کاڵاکە نەدۆزرایەوە.' });
        }

        const {
            barcode, name, category_id, brand, model, type,
            cost_price_usd, sell_price_usd, cost_price_iqd, sell_price_iqd,
            stock_quantity, min_stock_alert, notes, image_url
        } = req.body;

        // پشکنینی دووبارە نەبوونی بارکۆد لەسەر کاڵای تر
        if (barcode) {
            const dup = db.prepare('SELECT id FROM products WHERE barcode = ? AND id != ?').get(barcode, id);
            if (dup) {
                return res.status(400).json({ success: false, message: 'ئەم بارکۆدە پێشتر لەسەر کاڵایەکی تر تۆمارکراوە.' });
            }
        }

        // بۆ مۆبایلەکان، عەدەدی مەخزەن هەمیشە بەپێی ژمارەی ئامێرە بەردەستەکانی IMEI هەژمار دەکرێت
        let finalStock = stock_quantity;
        if (type === 'phone') {
            const countRow = db.prepare("SELECT COUNT(*) as n FROM phone_items WHERE product_id = ? AND status = 'in_stock'").get(id) as any;
            finalStock = countRow ? countRow.n : 0;
        }

        const stmt = db.prepare(`
            UPDATE products SET
                barcode = ?, name = ?, category_id = ?, brand = ?, model = ?, type = ?,
                cost_price_usd = ?, sell_price_usd = ?, cost_price_iqd = ?, sell_price_iqd = ?,
                stock_quantity = ?, min_stock_alert = ?, notes = ?, image_url = ?, updated_at = datetime('now', 'localtime')
            WHERE id = ?
        `);

        stmt.run(
            barcode || null, name, category_id || null, brand || null, model || null, type,
            cost_price_usd, sell_price_usd, cost_price_iqd, sell_price_iqd,
            finalStock, min_stock_alert, notes, image_url?.trim() || null, id
        );

        // ئەرشیفکردنی گۆڕانکاری نرخ یان کاڵا
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'UPDATE',
            module: 'INVENTORY',
            recordId: String(id),
            description: `دەستکاری کاڵای (${name}) کرا. نرخی پێشوو: $${oldProduct.sell_price_usd}، نرخی نوێ: $${sell_price_usd}`,
            oldValues: oldProduct,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'زانیاری کاڵاکە نوێکرایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە دەستکاریکردنی کاڵا: ' + err.message });
    }
});

/**
 * زیادکردنی ئامێری مۆبایل بە IMEI بۆ کۆگا (Add Phone Item with IMEI)
 */
router.post('/:id/phones', authenticateToken, (req: Request, res: Response) => {
    try {
        const productId = Number(req.params.id);
        const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId) as any;

        if (!product || product.type !== 'phone') {
            return res.status(400).json({ success: false, message: 'ئەم کاڵایە مۆبایل یان تابلێت نییە.' });
        }

        const {
            imei_1, imei_2, serial_number, color, storage,
            condition, battery_health, cost_price_usd, sell_price_usd, notes
        } = req.body;

        if (!imei_1 || !condition) {
            return res.status(400).json({ success: false, message: 'کۆدی IMEI 1 و باری ئامێر (نوێ/بەکارهاتوو) پێویستن.' });
        }

        // پشکنینی دووبارە نەبوونی IMEI
        const imeiExists = db.prepare('SELECT id FROM phone_items WHERE imei_1 = ? OR imei_2 = ?').get(imei_1, imei_1);
        if (imeiExists) {
            return res.status(400).json({ success: false, message: 'ئەم ژمارەی IMEI پێشتر تۆمارکراوە.' });
        }

        // جێبەجێکردن لەناو ترانزاکشن تا عەدەدی کۆگاش زیاد بکات
        const addPhoneTx = db.transaction(() => {
            const stmt = db.prepare(`
                INSERT INTO phone_items (
                    product_id, imei_1, imei_2, serial_number, color, storage,
                    condition, battery_health, cost_price_usd, sell_price_usd, notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `);

            const result = stmt.run(
                productId, imei_1, imei_2 || null, serial_number || null, color || null, storage || null,
                condition, battery_health || null, cost_price_usd || product.cost_price_usd,
                sell_price_usd || product.sell_price_usd, notes || null
            );

            // زیادکردنی عەدەدی کۆگای سەرەکی بە ١ دانە
            db.prepare('UPDATE products SET stock_quantity = stock_quantity + 1, updated_at = datetime(\'now\', \'localtime\') WHERE id = ?').run(productId);

            return result.lastInsertRowid;
        });

        const phoneItemId = addPhoneTx();

        // ئەرشیف
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'INVENTORY',
            recordId: String(phoneItemId),
            description: `ئامێری مۆبایلی (${product.name}) بە IMEI (${imei_1}) و دۆخی (${condition}) بۆ کۆگا زیادکرا.`,
            newValues: req.body,
            ipAddress: req.ip
        });

        res.status(201).json({ success: true, message: 'مۆبایلەکە بە سەرکەوتوویی زیادکرا.', phoneItemId });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە زیادکردنی مۆبایل: ' + err.message });
    }
});

/**
 * سڕینەوەی کاڵا (Soft Delete Product)
 */
router.delete('/:id', authenticateToken, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const product = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').get(id) as any;
        if (!product) {
            return res.status(404).json({ success: false, message: 'کاڵاکە نەدۆزرایەوە.' });
        }

        db.prepare("UPDATE products SET is_active = 0, updated_at = datetime('now', 'localtime') WHERE id = ?").run(id);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'DELETE',
            module: 'INVENTORY',
            recordId: String(id),
            description: `کاڵای (${product.name}) لە لیستی چالاکی کۆگا سڕایەوە.`,
            oldValues: product,
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'کاڵاکە بە سەرکەوتوویی سڕایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە سڕینەوەی کاڵا: ' + err.message });
    }
});

/**
 * سڕینەوەی ئامێرێکی مۆبایل بە IMEI (تەنها ئەگەر هێشتا لە کۆگادابێت)
 */
router.delete('/phones/:phoneId', authenticateToken, (req: Request, res: Response) => {
    try {
        const phoneId = Number(req.params.phoneId);
        const phone = db.prepare('SELECT * FROM phone_items WHERE id = ?').get(phoneId) as any;
        if (!phone) {
            return res.status(404).json({ success: false, message: 'ئامێرەکە نەدۆزرایەوە.' });
        }
        if (phone.status !== 'in_stock') {
            return res.status(400).json({ success: false, message: 'ناتوانرێت ئامێرێکی فرۆشراو بسڕدرێتەوە.' });
        }

        const delTx = db.transaction(() => {
            db.prepare('DELETE FROM phone_items WHERE id = ?').run(phoneId);
            db.prepare("UPDATE products SET stock_quantity = MAX(0, stock_quantity - 1), updated_at = datetime('now', 'localtime') WHERE id = ?").run(phone.product_id);
        });
        delTx();

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'DELETE',
            module: 'INVENTORY',
            recordId: String(phoneId),
            description: `ئامێری مۆبایل بە کۆدی IMEI (${phone.imei_1}) لە کۆگا سڕایەوە.`,
            oldValues: phone,
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'ئامێرەکە بە سەرکەوتوویی لە کۆگا سڕایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە سڕینەوەی ئامێر: ' + err.message });
    }
});

export default router;
