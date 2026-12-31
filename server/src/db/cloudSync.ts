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
let inFlightSync: Promise<boolean> | null = null;
let pendingResync = false;
let syncTimer: NodeJS.Timeout | null = null;
let inFlightRestore: Promise<RestoreResult> | null = null;
let lastMetaCheckAt = 0;

export type RestoreResult = 'restored' | 'empty' | 'error' | 'disabled';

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
        isVercel: Boolean(process.env.VERCEL),
        lastSyncAt,
        lastError,
        key: REDIS_DATA_KEY,
    };
}

/**
 * گەڕاندنەوەی داتابەیس لە Upstash Redis / Vercel KV Cloud پێش کردنەوەی SQLite (بە قوفڵی Single-Flight)
 */
export async function restoreDatabaseFromCloud(dbPath: string): Promise<RestoreResult> {
    if (inFlightRestore) return inFlightRestore;
    inFlightRestore = (async (): Promise<RestoreResult> => {
        const redis = getRedisClient();
        if (!redis) return 'disabled';

        try {
            const [b64, meta] = await Promise.all([
                redis.get<string>(REDIS_DATA_KEY),
                redis.get<{ updatedAt?: string }>(REDIS_META_KEY),
            ]);

            if (!b64 || typeof b64 !== 'string') {
                console.log('☁️ هیچ کۆپییەکی پێشووی داتابەیس لە Upstash/Vercel KV نەدۆزرایەوە — داتابەیسی نوێ دروست دەکرێت.');
                return 'empty';
            }

            const gzBuf = Buffer.from(b64, 'base64');
            const sqliteBuf = zlib.gunzipSync(gzBuf);

            const header = sqliteBuf.subarray(0, 16).toString('utf-8');
            if (!header.startsWith('SQLite format 3')) {
                throw new Error('Invalid SQLite header in cloud snapshot');
            }

            fs.mkdirSync(path.dirname(dbPath), { recursive: true });

            for (const suffix of ['-wal', '-shm']) {
                const walFile = `${dbPath}${suffix}`;
                if (fs.existsSync(walFile)) {
                    fs.unlinkSync(walFile);
                }
            }

            const tmpPath = `${dbPath}.restore.${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
            fs.writeFileSync(tmpPath, sqliteBuf);
            fs.renameSync(tmpPath, dbPath);

            lastSyncAt = meta?.updatedAt || new Date().toISOString();
            lastMetaCheckAt = Date.now();
            lastError = null;
            console.log(`☁️ داتابەیسی «روئیا» لە Upstash/Vercel KV گەڕێندرایەوە (${Math.round(sqliteBuf.length / 1024)} KB).`);
            return 'restored';
        } catch (err: any) {
            lastError = err?.message || 'Cloud restore failed';
            console.error('⚠️ هەڵە لە گەڕاندنەوەی داتابەیس لە کڵاود:', err);
            return 'error';
        } finally {
            inFlightRestore = null;
        }
    })();
    return inFlightRestore;
}

/**
 * پشکنین بۆ داتای نوێتر لە کڵاود (تایبەت بە فرە-ئامێر و Vercel Fluid Compute)
 */
export async function syncFromCloudIfNewer(dbPath: string, reopenDb: () => void, forceCheck = false): Promise<boolean> {
    if (inFlightSync) return false;
    if (inFlightRestore) {
        await inFlightRestore;
        return false;
    }

    const now = Date.now();
    // بۆ داواکاری خێرای پشت لە دوای یەک (GET)، هەر ٢ چرکە جارێک مێتا دەپشکنێت
    if (!forceCheck && lastSyncAt && now - lastMetaCheckAt < 2000) {
        return false;
    }

    const redis = getRedisClient();
    if (!redis) return false;

    try {
        lastMetaCheckAt = now;
        const meta = await redis.get<{ updatedAt?: string }>(REDIS_META_KEY);
        if (meta?.updatedAt && meta.updatedAt !== lastSyncAt) {
            const restoreStatus = await restoreDatabaseFromCloud(dbPath);
            if (restoreStatus === 'restored') {
                reopenDb();
                return true;
            }
        }
    } catch (err: any) {
        lastError = err?.message || 'Cloud check failed';
    }
    return false;
}

/**
 * ناردنی کۆپییەکی WAL-Safe و پەستێنراوی داتابەیس بۆ Upstash Redis / Vercel KV
 * بە شێوەی Queue-Safe بۆ ئەوەی هیچ گۆڕانکارییەکی هاوکات ون نەبێت.
 */
export async function syncDatabaseToCloudNow(db: any, dbPath: string): Promise<boolean> {
    const redis = getRedisClient();
    if (!redis) return false;

    if (inFlightSync) {
        pendingResync = true;
        await inFlightSync;
        if (inFlightSync) {
            return await inFlightSync;
        }
        return lastError === null;
    }

    const runSyncLoop = async (): Promise<boolean> => {
        let ok = false;
        do {
            pendingResync = false;
            const tempBackupPath = `${dbPath}.cloudsync.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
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
                ok = true;
            } catch (err: any) {
                lastError = err?.message || 'Cloud sync failed';
                console.error('⚠️ هەڵە لە هاوکاتکردنی داتابەیس بۆ کڵاود:', err);
                ok = false;
            } finally {
                try {
                    if (fs.existsSync(tempBackupPath)) fs.unlinkSync(tempBackupPath);
                } catch {
                    // ignore cleanup error
                }
            }
        } while (pendingResync);
        return ok;
    };

    inFlightSync = runSyncLoop().finally(() => {
        inFlightSync = null;
    });

    return inFlightSync;
}

/**
 * خشتەبەندکردنی هاوکاتکردنی خۆکار بۆ سێرڤەری هەمیشەیی (لۆکاڵ / Render)
 */
export function scheduleCloudSync(db: any, dbPath: string): void {
    if (!isCloudSyncEnabled()) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
        syncTimer = null;
        void syncDatabaseToCloudNow(db, dbPath);
    }, 800);
}
