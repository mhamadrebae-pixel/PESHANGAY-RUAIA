import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, logActivity } from '../db/database.js';
import { JWT_SECRET, authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

/**
 * چوونەژوورەوەی بەکارهێنەر (Login)
 */
router.post('/login', (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ success: false, message: 'تکایە ناوی بەکارهێنەر و تێپەڕەوشە بنووسە.' });
        }

        const user = db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1').get(username) as any;

        if (!user) {
            return res.status(401).json({ success: false, message: 'ناوی بەکارهێنەر یان تێپەڕەوشە هەڵەیە.' });
        }

        const passwordMatch = bcrypt.compareSync(password, user.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({ success: false, message: 'ناوی بەکارهێنەر یان تێپەڕەوشە هەڵەیە.' });
        }

        const token = jwt.sign(
            { id: user.id, name: user.name, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '30d' }
        );

        // تۆمارکردنی لە ئەرشیف (Audit Log)
        logActivity({
            userId: user.id,
            userName: user.name,
            action: 'LOGIN',
            module: 'AUTH',
            recordId: String(user.id),
            description: `بەکارهێنەر (${user.name}) بە سەرکەوتوویی چووە ژوورەوە.`,
            ipAddress: req.ip
        });

        res.json({
            success: true,
            message: 'بە سەرکەوتوویی چوویتە ژوورەوە.',
            token,
            user: {
                id: user.id,
                name: user.name,
                username: user.username,
                role: user.role,
                phone: user.phone
            }
        });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵەیەک لە سێرڤەر ڕوویدا: ' + err.message });
    }
});

/**
 * پشکنینی پڕۆفایلی بەکارهێنەری ئێستا
 */
router.get('/me', authenticateToken, (req: Request, res: Response) => {
    const user = db.prepare('SELECT id, name, username, role, phone, created_at FROM users WHERE id = ?').get(req.user!.id);
    if (!user) {
        return res.status(404).json({ success: false, message: 'بەکارهێنەر نەدۆزرایەوە.' });
    }
    res.json({ success: true, user });
});

/**
 * لیستی هەموو بەکارهێنەران (تەنها بۆ ئەدمین)
 */
router.get('/users', authenticateToken, requireAdmin, (_req: Request, res: Response) => {
    const users = db.prepare('SELECT id, name, username, role, phone, is_active, created_at FROM users ORDER BY id ASC').all();
    res.json({ success: true, users });
});

/**
 * زیادکردنی بەکارهێنەری نوێ (کارمەند / ئەدمین)
 */
router.post('/users', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    try {
        const { name, username, password, role, phone } = req.body;

        if (!name || !username || !password || !role) {
            return res.status(400).json({ success: false, message: 'تکایە هەموو بوارە سەرەکییەکان پڕبکەرەوە.' });
        }

        const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (existing) {
            return res.status(400).json({ success: false, message: 'ئەم ناوی بەکارهێنەرە پێشتر بەکارهاتووە.' });
        }

        const passwordHash = bcrypt.hashSync(password, 10);
        const stmt = db.prepare(`
            INSERT INTO users (name, username, password_hash, role, phone)
            VALUES (?, ?, ?, ?, ?)
        `);
        const result = stmt.run(name, username, passwordHash, role, phone || null);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'CREATE',
            module: 'AUTH',
            recordId: String(result.lastInsertRowid),
            description: `بەکارهێنەری نوێ بە ناوی (${name}) و دەسەڵاتی (${role}) دروستکرا.`,
            newValues: { name, username, role, phone },
            ipAddress: req.ip
        });

        res.status(201).json({ success: true, message: 'بەکارهێنەری نوێ بە سەرکەوتوویی زیادکرا.', userId: result.lastInsertRowid });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە زیادکردنی بەکارهێنەر: ' + err.message });
    }
});

/**
 * گۆڕینی تێپەڕەوشەی بەکارهێنەری ئێستا (Change Own Password)
 */
router.post('/change-password', authenticateToken, (req: Request, res: Response) => {
    try {
        const { current_password, new_password } = req.body;
        if (!current_password || !new_password || String(new_password).length < 4) {
            return res.status(400).json({ success: false, message: 'تکایە تێپەڕەوشەی ئێستا و تێپەڕەوشەی نوێ (لانیکەم ٤ پیت) بنووسە.' });
        }

        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any;
        if (!user || !bcrypt.compareSync(current_password, user.password_hash)) {
            return res.status(400).json({ success: false, message: 'تێپەڕەوشەی ئێستا هەڵەیە.' });
        }

        const newHash = bcrypt.hashSync(new_password, 10);
        db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, user.id);

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'UPDATE',
            module: 'AUTH',
            recordId: String(user.id),
            description: `بەکارهێنەر (${user.name}) تێپەڕەوشەکەی خۆی گۆڕی.`,
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'تێپەڕەوشەکەت بە سەرکەوتوویی گۆڕدرا.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە گۆڕینی تێپەڕەوشە: ' + err.message });
    }
});

/**
 * دەستکاریکردن یان چالاک/ناچالاککردنی کارمەند (تەنها ئەدمین)
 */
router.patch('/users/:id', authenticateToken, requireAdmin, (req: Request, res: Response) => {
    try {
        const id = Number(req.params.id);
        const target = db.prepare('SELECT id, name, username, role, phone, is_active FROM users WHERE id = ?').get(id) as any;
        if (!target) {
            return res.status(404).json({ success: false, message: 'بەکارهێنەر نەدۆزرایەوە.' });
        }

        const { name, role, phone, is_active, new_password } = req.body;

        // ڕێگری لە ناچالاککردنی هەژماری خۆت
        if (id === req.user!.id && is_active === 0) {
            return res.status(400).json({ success: false, message: 'ناتوانیت هەژماری خۆت ناچالاک بکەیت.' });
        }

        const nextName = name ?? target.name;
        const nextRole = role ?? target.role;
        const nextPhone = phone !== undefined ? phone : target.phone;
        const nextActive = is_active !== undefined ? (is_active ? 1 : 0) : target.is_active;

        db.prepare('UPDATE users SET name = ?, role = ?, phone = ?, is_active = ? WHERE id = ?')
            .run(nextName, nextRole, nextPhone, nextActive, id);

        if (new_password && String(new_password).length >= 4) {
            const hash = bcrypt.hashSync(new_password, 10);
            db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, id);
        }

        logActivity({
            userId: req.user!.id,
            userName: req.user!.name,
            action: 'UPDATE',
            module: 'AUTH',
            recordId: String(id),
            description: `دەسەڵات یان باری کارمەند (${nextName}) نوێکرایەوە.`,
            oldValues: target,
            newValues: { name: nextName, role: nextRole, phone: nextPhone, is_active: nextActive, password_reset: Boolean(new_password) },
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'زانیاری بەکارهێنەر نوێکرایەوە.' });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە نوێکردنەوەی بەکارهێنەر: ' + err.message });
    }
});

export default router;
