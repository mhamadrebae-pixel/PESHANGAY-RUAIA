import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { db, DB_PATH, initializeDatabase } from './db/database.js';
import { getCloudSyncStatus, scheduleCloudSync, syncDatabaseToCloudNow } from './db/cloudSync.js';

import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import customerRoutes from './routes/customers.js';
import saleRoutes from './routes/sales.js';
import installmentRoutes from './routes/installments.js';
import debtRoutes from './routes/debts.js';
import expenseRoutes from './routes/expenses.js';
import supplierRoutes from './routes/suppliers.js';
import dashboardRoutes from './routes/dashboard.js';
import settingRoutes from './routes/settings.js';
import auditRoutes from './routes/audit.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// ڕێکخستنی Middleware
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// دەستپێکردنی داتابەیس
initializeDatabase();

// هاوکاتکردنی خۆکار لەگەڵ Upstash Cloud دوای هەر گۆڕانکارییەکی سەرکەوتوو لە داتابەیس
app.use('/api', (req, res, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
        res.on('finish', () => {
            if (res.statusCode < 400) {
                scheduleCloudSync(db, DB_PATH);
            }
        });
    }
    next();
});

// بەستنەوەی ڕێڕەوەکانی API
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/installments', installmentRoutes);
app.use('/api/debts', debtRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/audit-logs', auditRoutes);

// پشکنینی کارکردنی سێرڤەر (Health Check)
app.get('/api/health', (_req, res) => {
    res.json({
        success: true,
        message: 'سێرڤەری سیستەمی دوکانی مۆبایلی «روئیا» چالاکە.',
        cloud_sync: getCloudSyncStatus(),
        time: new Date().toISOString()
    });
});

// ڕێگریکردن لە پچڕانی سێرڤەر بەهۆی داتای هەڵە یان هەڵەی نەبینراو
process.on('uncaughtException', (err) => {
    console.error('⚠️ [Uncaught Exception]:', err);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('⚠️ [Unhandled Rejection]:', reason);
});

// پیشاندانی فرۆنتئێند بە شێوەی ڕاستەوخۆ لەسەر سێرڤەر (Unified Server + Client)
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get(/^(?!\/api).*/, (_req, res) => {
        res.sendFile(path.join(clientDistPath, 'index.html'));
    });
}

// چارەسەرکردنی هەڵە گشتییەکان (Error Handling Middleware)
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as any).status === 400) {
        return res.status(400).json({
            success: false,
            message: 'فۆرماتی داتای نێردراو نادروستە (Invalid JSON Body).'
        });
    }
    console.error('⚠️ [Server Error]:', err);
    res.status(500).json({
        success: false,
        message: 'هەڵەیەکی چاوەڕواننەکراو لە سێرڤەر ڕوویدا.'
    });
});

app.listen(PORT, () => {
    console.log(`🚀 سێرڤەری روئیا لەسەر پۆرتی http://localhost:${PORT} کار دەکات.`);
});

// پاشەکەوتکردنی کۆتا گۆڕانکارییەکان بۆ Upstash Cloud پێش کوژانەوەی سێرڤەر (Render Sleep / Restart)
async function handleGracefulShutdown(signal: string) {
    console.log(`🛑 پەیامی (${signal}) وەرگیرا — دڵنیابوون لە پاشەکەوتکردنی کڵاود...`);
    try {
        await syncDatabaseToCloudNow(db, DB_PATH);
    } catch {
        // ignore
    }
    process.exit(0);
}
process.on('SIGTERM', () => void handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void handleGracefulShutdown('SIGINT'));

export default app;
