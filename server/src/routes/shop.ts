import { Router, Request, Response } from 'express';
import { db } from '../db/database.js';

const router = Router();

/**
 * وەرگرتنی کەتەلۆگی گشتی فرۆشگای ئۆنڵاین (Public Storefront Catalog)
 * تەنها زانیاری گشتی دەگەڕێنێتەوە — بێ نرخی کڕین، بێ IMEI، بێ داتای نهێنی.
 */
router.get('/catalog', (req: Request, res: Response) => {
    try {
        const { search, category_id, type, brand, in_stock_only } = req.query;

        // ١. زانیاری گشتی دوکان و نرخی دۆلار
        const allowedKeys = [
            'shop_name',
            'shop_phone_1',
            'shop_phone_2',
            'shop_whatsapp',
            'shop_address',
            'shop_location_url',
            'exchange_rate',
            'shop_tagline',
        ];
        const placeholders = allowedKeys.map(() => '?').join(',');
        const settingRows = db
            .prepare(`SELECT key, value FROM settings WHERE key IN (${placeholders})`)
            .all(...allowedKeys) as { key: string; value: string }[];

        const shop: Record<string, string> = {
            shop_name: 'روئیا - مۆبایل و پێداویستی',
            shop_phone_1: '0750 000 0000',
            shop_phone_2: '',
            shop_whatsapp: '',
            shop_address: 'کوردستان',
            shop_location_url: 'https://maps.app.goo.gl/1MstcfB8gqHTc9xS7',
            exchange_rate: '153000',
            shop_tagline: 'باشترین مۆبایل و ئێکسسواراتی ئەسڵی بە گەرەنتی و نرخی گونجاو',
        };
        for (const row of settingRows) {
            if (row.value !== undefined && row.value !== null && String(row.value).trim() !== '') {
                shop[row.key] = row.value;
            }
        }

        // ٢. پۆلێنەکان لەگەڵ ژمارەی کاڵا چالاکەکان
        const categories = db
            .prepare(`
                SELECT
                    c.id,
                    c.name_ku,
                    c.name_en,
                    c.type,
                    c.icon,
                    COUNT(CASE WHEN p.is_active = 1 THEN 1 END) as product_count
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id
                GROUP BY c.id
                ORDER BY c.id ASC
            `)
            .all();

        // ٣. کاڵاکانی فرۆشگا (بێ نرخی کڕین)
        let query = `
            SELECT
                p.id,
                p.name,
                p.category_id,
                c.name_ku as category_name,
                p.brand,
                p.model,
                p.type,
                p.sell_price_usd,
                p.sell_price_iqd,
                p.stock_quantity,
                p.notes,
                p.image_url,
                p.created_at
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE p.is_active = 1
        `;
        const params: any[] = [];

        if (search) {
            query += ` AND (p.name LIKE ? OR p.brand LIKE ? OR p.model LIKE ? OR p.notes LIKE ?)`;
            const s = `%${String(search).trim()}%`;
            params.push(s, s, s, s);
        }

        if (category_id) {
            query += ` AND p.category_id = ?`;
            params.push(Number(category_id));
        }

        if (type === 'phone' || type === 'accessory') {
            query += ` AND p.type = ?`;
            params.push(type);
        }

        if (brand) {
            query += ` AND LOWER(p.brand) = LOWER(?)`;
            params.push(String(brand).trim());
        }

        if (in_stock_only === 'true') {
            query += ` AND p.stock_quantity > 0`;
        }

        query += ` ORDER BY CASE WHEN p.stock_quantity > 0 THEN 0 ELSE 1 END, p.id DESC`;

        const products = db.prepare(query).all(...params) as any[];

        // ٤. بژاردە بەردەستەکانی مۆبایل (ڕەنگ، بیرگە، دۆخی نوێ/بەکارهاتوو، تەندروستی پاتری) بێ IMEI
        const phoneVariantsRows = db
            .prepare(`
                SELECT
                    product_id,
                    COALESCE(color, '') as color,
                    COALESCE(storage, '') as storage,
                    condition,
                    battery_health,
                    sell_price_usd,
                    COUNT(*) as available_count
                FROM phone_items
                WHERE status = 'in_stock'
                GROUP BY product_id, COALESCE(color, ''), COALESCE(storage, ''), condition, battery_health, sell_price_usd
                ORDER BY sell_price_usd ASC
            `)
            .all() as any[];

        const variantsByProduct = new Map<number, any[]>();
        for (const v of phoneVariantsRows) {
            const list = variantsByProduct.get(v.product_id) || [];
            list.push({
                color: v.color || null,
                storage: v.storage || null,
                condition: v.condition,
                battery_health: v.battery_health ?? null,
                sell_price_usd: v.sell_price_usd,
                available_count: v.available_count,
            });
            variantsByProduct.set(v.product_id, list);
        }

        const exchangeRate = Number(shop.exchange_rate) || 153000;

        const enrichedProducts = products.map((p) => {
            const variants = p.type === 'phone' ? (variantsByProduct.get(p.id) || []) : [];
            const minVariantPrice =
                variants.length > 0
                    ? Math.min(...variants.map((v) => Number(v.sell_price_usd) || p.sell_price_usd))
                    : p.sell_price_usd;
            const displayPriceUsd = p.sell_price_usd > 0 ? p.sell_price_usd : minVariantPrice;
            const displayPriceIqd =
                p.sell_price_iqd > 0
                    ? p.sell_price_iqd
                    : Math.round((displayPriceUsd * exchangeRate) / 100 / 250) * 250;

            return {
                ...p,
                sell_price_usd: displayPriceUsd,
                sell_price_iqd: displayPriceIqd,
                variants,
            };
        });

        // ٥. لیستی براندە بەردەستەکان بۆ فلتەر
        const brands = Array.from(
            new Set(
                products
                    .map((p) => (p.brand ? String(p.brand).trim() : ''))
                    .filter(Boolean)
            )
        ).sort((a, b) => a.localeCompare(b));

        res.json({
            success: true,
            shop,
            categories,
            brands,
            products: enrichedProducts,
        });
    } catch (err: any) {
        res.status(500).json({
            success: false,
            message: 'هەڵە لە بارکردنی فرۆشگای ئۆنڵاین: ' + err.message,
        });
    }
});

export default router;
