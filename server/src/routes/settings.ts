import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { db, DB_PATH, logActivity } from '../db/database.js';
import { getCloudSyncStatus, syncDatabaseToCloudNow } from '../db/cloudSync.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKUPS_DIR = process.env.VERCEL ? '/tmp/backups' : path.resolve(__dirname, '../../../backups');

const router = Router();

/**
 * وەرگرتنی هەموو ڕێکخستنەکان
 */
router.get('/', authenticateToken, (_req: Request, res: Response) => {
    try {
        const rows = db.prepare('SELECT * FROM settings').all() as any[];
        const settings: any = {};
        for (const row of rows) {
            settings[row.key] = row.value;
        }
        res.json({ success: true, settings, raw: rows });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی ڕێکخستنەکان: ' + err.message });
    }
});

/**
 * نوێکردنەوەی ڕێکخستنەکان (تەنها ئەدمین)
 */
router.put('/', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    try {
        const updates = req.body; // { key: value, ... }

        if (!updates || typeof updates !== 'object') {
            return res.status(400).json({ success: false, message: 'داتای ڕێکخستن نادروستە.' });
        }

        const updateTx = db.transaction(() => {
            const stmt = db.prepare(`
                INSERT INTO settings (key, value, updated_at)
                VALUES (?, ?, datetime('now', 'localtime'))
                ON CONFLICT(key) DO UPDATE SET
                    value = excluded.value,
                    updated_at = datetime('now', 'localtime')
            `);

            for (const [key, value] of Object.entries(updates)) {
                stmt.run(key, String(value));
            }
        });

        updateTx();

        // ئەرشیف
        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'UPDATE',
            module: 'SETTINGS',
            description: `دەستکاری ڕێکخستنەکانی سیستەم کرا (وەک نرخی دۆلار یان زانیاری دوکان).`,
            newValues: updates,
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'ڕێکخستنەکان بە سەرکەوتوویی نوێکرانەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە نوێکردنەوەی ڕێکخستن: ' + err.message });
    }
});

/**
 * دروستکردنی باکئەپی پارێزراوی SQLite لەسەر کۆمپیوتەر (WAL-Safe Online Backup)
 */
router.post('/backup-local', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
        if (!fs.existsSync(BACKUPS_DIR)) {
            fs.mkdirSync(BACKUPS_DIR, { recursive: true });
        }

        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const fileName = `ruya-db-backup-${stamp}.db`;
        const fullPath = path.join(BACKUPS_DIR, fileName);

        await db.backup(fullPath);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'SETTINGS',
            description: `باکئەپی تەواوی داتابەیس لە فۆڵدەری backups دروستکرا (${fileName}).`,
            ipAddress: req.ip
        });

        res.json({
            success: true,
            message: `باکئەپ بە سەرکەوتوویی پارێزرا: ${fileName}`,
            fileName,
            path: fullPath
        });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە دروستکردنی باکئەپ: ' + err.message });
    }
});

/**
 * دابەزاندنی ڕاستەوخۆی باکئەپی داتابەیس (Download .db Backup)
 */
router.get('/backup-download', authenticateToken, requireAdmin, async (req: Request, res: Response) => {
    try {
        if (!fs.existsSync(BACKUPS_DIR)) {
            fs.mkdirSync(BACKUPS_DIR, { recursive: true });
        }

        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const fileName = `ruya-mobile-backup-${stamp}.db`;
        const fullPath = path.join(BACKUPS_DIR, fileName);

        await db.backup(fullPath);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'SETTINGS',
            description: `فایلی باکئەپی داتابەیس دابەزێنرا (${fileName}).`,
            ipAddress: req.ip
        });

        res.download(fullPath, fileName);
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە دابەزاندنی باکئەپ: ' + err.message });
    }
});

/**
 * دۆخی پەیوەندی بە Upstash Cloud Sync
 */
router.get('/cloud-status', authenticateToken, (_req: Request, res: Response) => {
    res.json({ success: true, cloud: getCloudSyncStatus() });
});

/**
 * هاوکاتکردنی دەستیی خێرا لەگەڵ Upstash Cloud
 */
router.post('/cloud-sync', authenticateToken, requireAdmin, async (_req: Request, res: Response) => {
    try {
        const status = getCloudSyncStatus();
        if (!status.enabled) {
            return res.status(400).json({
                success: false,
                message: 'کلیلەکانی Upstash Redis (UPSTASH_REDIS_REST_URL و UPSTASH_REDIS_REST_TOKEN) لە سێرڤەر دیاری نەکراون.'
            });
        }
        const ok = await syncDatabaseToCloudNow(db, DB_PATH);
        if (!ok) {
            return res.status(500).json({ success: false, message: 'هاوکاتکردن لەگەڵ کڵاود سەرکەوتوو نەبوو.' });
        }
        res.json({ success: true, message: 'تەواوی داتابەیس بە سەرکەوتوویی هاوکات کرا لەگەڵ Upstash Cloud.', cloud: getCloudSyncStatus() });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە هاوکاتکردنی کڵاود: ' + err.message });
    }
});

export default router;
