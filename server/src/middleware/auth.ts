import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/database.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'ruya_mobile_secret_key_2026_safe_jwt';

export interface AuthUser {
    id: number;
    name: string;
    username: string;
    role: 'admin' | 'cashier';
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

/**
 * دڵنیابوون لەوەی بەکارهێنەر چووەتە ژوورەوە و هەژمارەکەی چالاکە (Authentication Middleware)
 */
export function authenticateToken(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ success: false, message: 'تکایە سەرەتا بچۆ ژوورەوە (تۆکن بوونی نییە).' });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET) as AuthUser;
        // دڵنیابوونەوە لەوەی هەژمارەکە هێشتا چالاکە و ڕانەگیراوە
        const dbUser = db.prepare('SELECT id, name, username, role, is_active FROM users WHERE id = ?').get(decoded.id) as any;
        if (!dbUser || dbUser.is_active !== 1) {
            return res.status(401).json({ success: false, message: 'هەژمارەکەت ڕاگیراوە یان بوونی نییە. تکایە پەیوەندی بە بەڕێوەبەرەوە بکە.' });
        }

        req.user = {
            id: dbUser.id,
            name: dbUser.name,
            username: dbUser.username,
            role: dbUser.role,
        };
        next();
    } catch (_err) {
        return res.status(403).json({ success: false, message: 'تۆکنی بەکارهێنەر بەسەرچووە یان نادروستە.' });
    }
}

/**
 * تایبەت بە بەڕێوەبەر (Admin Only Middleware)
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'ئەم دەسەڵاتە تەنها بۆ بەڕێوەبەرە (Admin).' });
    }
    next();
}
