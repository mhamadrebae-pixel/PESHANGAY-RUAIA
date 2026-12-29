import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import dotenv from 'dotenv';
import { Redis } from '@upstash/redis';

dotenv.config();

const REDIS_DATA_KEY = process.env.UPSTASH_DB_KEY || 'ruya_mobile_sqlite_gz_b64';
const REDIS_META_KEY = process.env.UPSTASH_META_KEY || 'ruya_mobile_sync_meta';

let redisClient: Redis | null = null;
let lastSyncAt: string | null = null;
let lastError: string | null = null;
let isSyncing = false;
let pendingResync = false;
let syncTimer: NodeJS.Timeout | null = null;

function getRedisClient(): Redis | null {
    if (redisClient) return redisClient;
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
    if (url && token) {
        try {
            redisClient = new Redis({ url, token });
            return redisClient;
        } catch (err: any) {
            lastError = err?.message || 'Redis init failed';
            console.error('⚠️ Failed to initialize Upstash Redis client:', err);
        }
    }
    return null;
}

export function isCloudSyncEnabled(): boolean {
    return Boolean(
        (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
        (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
    );
}

export function getCloudSyncStatus() {
    return {
        enabled: isCloudSyncEnabled(),
        lastSyncAt,
        lastError,
        key: REDIS_DATA_KEY,
    };
}

/**
 * گەڕاندنەوەی داتابەیس لە Upstash Redis Cloud پێش کردنەوەی SQLite (لە کاتی داگیرسانی سێرڤەر)
 */
export async function restoreDatabaseFromCloud(dbPath: string): Promise<boolean> {
    const redis = getRedisClient();
    if (!redis) return false;

    try {
        const b64 = await redis.get<string>(REDIS_DATA_KEY);
        if (!b64 || typeof b64 !== 'string') {
            console.log('☁️ هیچ کۆپییەکی پێشووی داتابەیس لە Upstash Cloud نەدۆزرایەوە — داتابەیسی نوێ دروست دەکرێت.');
            return false;
        }

        const gzBuf = Buffer.from(b64, 'base64');
        const sqliteBuf = zlib.gunzipSync(gzBuf);

        // دڵنیابوون لە دروستیی هیدەری فایلی SQLite
        const header = sqliteBuf.subarray(0, 16).toString('utf-8');
        if (!header.startsWith('SQLite format 3')) {
            throw new Error('Invalid SQLite header in cloud snapshot');
        }

        fs.mkdirSync(path.dirname(dbPath), { recursive: true });

        // سڕینەوەی فایلە کاتییەکانی WAL/SHM پێش نووسینی کۆپی پاک
        for (const suffix of ['-wal', '-shm']) {
            const walFile = `${dbPath}${suffix}`;
            if (fs.existsSync(walFile)) {
                fs.unlinkSync(walFile);
            }
        }

        const tmpPath = `${dbPath}.restore.${Date.now()}`;
        fs.writeFileSync(tmpPath, sqliteBuf);
        fs.renameSync(tmpPath, dbPath);

        lastSyncAt = new Date().toISOString();
        lastError = null;
        console.log(`☁️ داتابەیسی دوکانی «روئیا» بە سەرکەوتوویی لە Upstash Cloud گەڕێندرایەوە (${Math.round(sqliteBuf.length / 1024)} KB).`);
        return true;
    } catch (err: any) {
        lastError = err?.message || 'Cloud restore failed';
        console.error('⚠️ هەڵە لە گەڕاندنەوەی داتابەیس لە Upstash Cloud:', err);
        return false;
    }
}

/**
 * ناردنی کۆپییەکی WAL-Safe و پەستێنراوی داتابەیس بۆ Upstash Redis Cloud
 */
export async function syncDatabaseToCloudNow(db: any, dbPath: string): Promise<boolean> {
    const redis = getRedisClient();
    if (!redis) return false;

    if (isSyncing) {
        pendingResync = true;
        return true;
    }

    isSyncing = true;
    const tempBackupPath = `${dbPath}.cloudsync.${Date.now()}.tmp`;

    try {
        await db.backup(tempBackupPath);
        const rawBuf = fs.readFileSync(tempBackupPath);
        const gzBuf = zlib.gzipSync(rawBuf, { level: 6 });
        const b64 = gzBuf.toString('base64');

        const nowIso = new Date().toISOString();
        await Promise.all([
            redis.set(REDIS_DATA_KEY, b64),
            redis.set(REDIS_META_KEY, {
                updatedAt: nowIso,
                rawBytes: rawBuf.length,
                compressedBytes: gzBuf.length,
                project: 'peshangay-ruaia-pos',
            }),
        ]);

        lastSyncAt = nowIso;
        lastError = null;
        return true;
    } catch (err: any) {
        lastError = err?.message || 'Cloud sync failed';
        console.error('⚠️ هەڵە لە هاوکاتکردنی داتابەیس بۆ Upstash Cloud:', err);
        return false;
    } finally {
        try {
            if (fs.existsSync(tempBackupPath)) fs.unlinkSync(tempBackupPath);
        } catch {
            // ignore cleanup error
        }
        isSyncing = false;
        if (pendingResync) {
            pendingResync = false;
            void syncDatabaseToCloudNow(db, dbPath);
        }
    }
}

/**
 * خشتەبەندکردنی هاوکاتکردنی خۆکار دوای هەر گۆڕانکارییەک (Debounced 800ms)
 */
export function scheduleCloudSync(db: any, dbPath: string): void {
    if (!isCloudSyncEnabled()) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
        syncTimer = null;
        void syncDatabaseToCloudNow(db, dbPath);
    }, 800);
}
