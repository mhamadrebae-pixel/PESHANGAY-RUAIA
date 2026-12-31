import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { restoreDatabaseFromCloud, scheduleCloudSync } from './cloudSync.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// شوێنی داتابەیس (لەسەر Vercel ناچارە لە /tmp بێت، لە لۆکاڵ لە فۆڵدەری پرۆژە)
const IS_VERCEL = Boolean(process.env.VERCEL);
export const DB_PATH = process.env.DB_PATH || (IS_VERCEL ? '/tmp/ruya_mobile.db' : path.resolve(__dirname, '../../ruya_mobile.db'));
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

// گەڕاندنەوەی داتابەیس لە Upstash / Vercel KV پێش کردنەوەی SQLite
const cloudRestoreResult = await restoreDatabaseFromCloud(DB_PATH);

function openSqliteConnection(): Database.Database {
    const conn = new Database(DB_PATH, {
        verbose: process.env.NODE_ENV === 'development' ? console.log : undefined
    });
    conn.pragma('foreign_keys = ON');
    conn.pragma('journal_mode = WAL');
    return conn;
}

let _db: Database.Database = openSqliteConnection();

/**
 * Proxy بۆ ئەوەی هەر کاتێک لەسەر Vercel داتابەیس لە کڵاودەوە نوێکرایەوە،
 * هەموو ڕێڕەوەکان خۆکارانە داتابەیسە نوێیەکە ببینن.
 */
export const db: Database.Database = new Proxy({} as Database.Database, {
    get(_target, prop) {
        const value = (_db as any)[prop];
        return typeof value === 'function' ? value.bind(_db) : value;
    }
});

export function reopenDatabase() {
    try {
        _db.close();
    } catch {
        // ignore
    }
    _db = openSqliteConnection();
}

/**
 * جێبەجێکردنی خشتەکان و داتای سەرەتایی
 */
export function initializeDatabase() {
    let schemaPath = path.resolve(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
        schemaPath = path.resolve(__dirname, '../../src/db/schema.sql');
    }
    const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
    db.exec(schemaSql);

    // نوێکردنەوەی ستوونی نوێ بۆ داتابەیسە کۆنەکان (Safe Migrations)
    const productColumns = db.prepare('PRAGMA table_info(products)').all() as { name: string }[];
    if (!productColumns.some((col) => col.name === 'image_url')) {
        db.exec('ALTER TABLE products ADD COLUMN image_url TEXT');
    }

    // زانیارییە سەرەتاییەکان ئەگەر داتابەیسەکە تازە بێت
    seedInitialData();

    // دڵنیابوون لە بوونی لینکی لۆکەیشنی گووگڵ ماپس تەنانەت بۆ داتابەیسە کۆنەکان
    db.prepare(`
        INSERT OR IGNORE INTO settings (key, value, description)
        VALUES ('shop_location_url', 'https://maps.app.goo.gl/1MstcfB8gqHTc9xS7', 'لینکی لۆکەیشنی دوکان لە Google Maps')
    `).run();

    // تەنها کاتێک کۆپیی سەرەتایی بنێرە بۆ Upstash کە دڵنیابین کڵاودەکە بەڕاستی بەتاڵ بووە (نەک لە کاتی هەڵەی تۆڕدا!)
    if (cloudRestoreResult === 'empty') {
        scheduleCloudSync(db, DB_PATH);
    }

    console.log('✅ بنکەدراوەی دوکانی «روئیا» بە سەرکەوتوویی ئامادە کرا.');
}

/**
 * تۆمارکردنی داتای سەرەتایی (Admin, Categories, Settings)
 */
function seedInitialData() {
    // ١. بەکارهێنەری سەرەکی (Admin)
    const adminCheck = db.prepare('SELECT id FROM users WHERE username = ?').get('admin');
    if (!adminCheck) {
        const passwordHash = bcrypt.hashSync('admin123', 10);
        const insertUser = db.prepare(`
            INSERT INTO users (name, username, password_hash, role, phone)
            VALUES (?, ?, ?, ?, ?)
        `);
        const result = insertUser.run('بەڕێوەبەری روئیا', 'admin', passwordHash, 'admin', '07500000000');

        // تۆمارکردنی لۆگی دروستبوونی یەکەم ئەدمین
        logActivity({
            userId: Number(result.lastInsertRowid),
            userName: 'سیستەم (System)',
            action: 'INITIALIZE',
            module: 'AUTH',
            recordId: String(result.lastInsertRowid),
            description: 'دروستکردنی بەکارهێنەری سەرەکی (Admin) بۆ یەکەم جار',
            newValues: { username: 'admin', role: 'admin' }
        });
    }

    // ٢. پۆلێنەکانی سەرەتایی (Categories)
    const categoryCount = db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number };
    if (categoryCount.count === 0) {
        const insertCat = db.prepare('INSERT INTO categories (name_ku, name_en, type, icon) VALUES (?, ?, ?, ?)');
        const categories = [
            ['مۆبایل', 'Smartphones', 'phone', 'smartphone'],
            ['تابلێت و ئایپاد', 'Tablets & iPads', 'phone', 'tablet'],
            ['بارگاویکەرەوە و کێبڵ', 'Chargers & Cables', 'accessory', 'cable'],
            ['کەلە و ئەداپتەر', 'Adapters & Plugs', 'accessory', 'plug'],
            ['هێتفۆن و ئێربۆدز', 'Headphones & Earbuds', 'accessory', 'headphones'],
            ['کەڤەر و بەرگ', 'Covers & Cases', 'accessory', 'shield'],
            ['شاشە پارێزەر (ستیکەر)', 'Screen Protectors', 'accessory', 'smartphone'],
            ['ئێکسسواراتی تر', 'Other Accessories', 'accessory', 'package']
        ];

        const insertMany = db.transaction(() => {
            for (const cat of categories) {
                insertCat.run(cat[0], cat[1], cat[2], cat[3]);
            }
        });
        insertMany();
    }

    // ٣. ڕێکخستنە سەرەتاییەکان (Settings)
    const settingsCheck = db.prepare('SELECT COUNT(*) as count FROM settings').get() as { count: number };
    if (settingsCheck.count === 0) {
        const insertSetting = db.prepare('INSERT INTO settings (key, value, description) VALUES (?, ?, ?)');
        const defaultSettings = [
            ['shop_name', 'روئیا - مۆبایل و پێداویستی', 'ناوی فەرمی دوکان بۆ ناو پسوولە و گرێبەست'],
            ['shop_phone_1', '0750 000 0000', 'ژمارەی تەلەفۆنی سەرەکی دوکان'],
            ['shop_phone_2', '0770 000 0000', 'ژمارەی تەلەفۆنی دووەم'],
            ['shop_address', 'کوردستان، هەولێر / سلێمانی، ناوبازاڕ', 'ناونیشانی فەرمی دوکان'],
            ['exchange_rate', '153000', 'نرخی ١٠٠ دۆلار بە دیناری عێراقی'],
            ['receipt_footer_note', 'سوپاس بۆ سەردانەکەتان. کاڵای فرۆشراو دوای ٣ ڕۆژ ناگۆڕدرێتەوە مەگەر کێشەی تەکنیکی هەبێت.', 'تێبینی ژێرەوەی پسوولەی فرۆشتن'],
            ['installment_terms', 'مەرجەکانی گرێبەستی قیست: کڕیار پابەندە لە بەرواری دیاریکراوی هەموو مانگێک بڕی دیاریکراو بداتەوە. لە کاتی دواکەوتن بەڕێوەبەرایەتی مافی یاسایی خۆیەتی داوای کۆی بڕی ماوە بکات.', 'مەرجە فەرمییەکانی گرێبەستی قیست']
        ];

        const insertSettingsTx = db.transaction(() => {
            for (const s of defaultSettings) {
                insertSetting.run(s[0], s[1], s[2]);
            }
        });
        insertSettingsTx();
    }
}

/**
 * تایبەتمەندی ئەرشیف و لۆگی ورد (Activity Audit Log Engine)
 */
export interface AuditLogEntry {
    userId?: number | null;
    userName: string;
    action: string;
    module: string;
    recordId?: string | null;
    description: string;
    oldValues?: any;
    newValues?: any;
    ipAddress?: string | null;
}

export function logActivity(entry: AuditLogEntry) {
    try {
        const stmt = db.prepare(`
            INSERT INTO audit_logs (
                user_id, user_name, action, module, record_id, 
                description, old_values, new_values, ip_address
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            entry.userId || null,
            entry.userName,
            entry.action,
            entry.module,
            entry.recordId || null,
            entry.description,
            entry.oldValues ? JSON.stringify(entry.oldValues) : null,
            entry.newValues ? JSON.stringify(entry.newValues) : null,
            entry.ipAddress || null
        );
    } catch (err) {
        console.error('هەڵە لە تۆمارکردنی لۆگی ئەرشیف:', err);
    }
}
