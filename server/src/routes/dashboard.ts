import { Router, Request, Response } from 'express';
import { db } from '../db/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

/**
 * ئامارە گشتی و وردەکانی داشبۆرد + خشتەی کاتی دانەوەی قەرز و قیستەکان
 */
router.get('/stats', authenticateToken, (_req: Request, res: Response) => {
    try {
        // ١. فرۆشتنی ئەمڕۆ (بێ هەژمارکردنی پسوولە هەڵوەشێنراوەکان)
        const todayStats = db.prepare(`
            SELECT 
                COUNT(*) as count,
                COALESCE(SUM(final_total), 0) as total_amount,
                COALESCE(SUM(paid_amount), 0) as paid_amount,
                COALESCE(SUM(CASE WHEN sale_type = 'cash' THEN final_total ELSE 0 END), 0) as cash_total,
                COALESCE(SUM(CASE WHEN sale_type = 'debt' THEN final_total ELSE 0 END), 0) as debt_total,
                COALESCE(SUM(CASE WHEN sale_type = 'installment' THEN final_total ELSE 0 END), 0) as installment_total
            FROM sales 
            WHERE status != 'cancelled' AND date(created_at) = date('now', 'localtime')
        `).get() as any;

        // ٢. فرۆشتنی ئەم مانگە
        const monthStats = db.prepare(`
            SELECT 
                COUNT(*) as count,
                COALESCE(SUM(final_total), 0) as total_amount,
                COALESCE(SUM(paid_amount), 0) as paid_amount
            FROM sales 
            WHERE status != 'cancelled' AND strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now', 'localtime')
        `).get() as any;

        // ٣. کۆی قەرزی لای کڕیاران
        const totalDebts = db.prepare(`
            SELECT COALESCE(SUM(d.remaining_amount), 0) as total_remaining,
                   COUNT(*) as active_count
            FROM debts d
            JOIN sales s ON d.sale_id = s.id
            WHERE d.status = 'active' AND s.status != 'cancelled'
        `).get() as any;

        // ٤. کۆی قیستە چالاکەکان و پارەی ماوە لە قیست
        const installmentStats = db.prepare(`
            SELECT 
                COUNT(*) as active_count,
                COALESCE(SUM(remaining_balance), 0) as total_remaining
            FROM installments 
            WHERE status = 'active'
        `).get() as any;

        // ٥. زەنگی ئاگادارکردنەوەی کەمی کاڵا لە کۆگا
        const lowStockProducts = db.prepare(`
            SELECT id, name, brand, model, stock_quantity, min_stock_alert, type
            FROM products 
            WHERE is_active = 1 AND stock_quantity <= min_stock_alert
            ORDER BY stock_quantity ASC LIMIT 10
        `).all();

        // ٦. ئاگاداری قیستە دواکەوتووەکان (بە پارەدانی بەشەکیشەوە)
        const overdueInstallmentsCount = db.prepare(`
            SELECT COUNT(*) as count 
            FROM installment_payments ip
            JOIN installments i ON ip.installment_id = i.id
            WHERE ip.status IN ('pending', 'partially_paid')
              AND date(ip.due_date) < date('now', 'localtime')
              AND i.status = 'active'
        `).get() as any;

        // ٧. هەژمارکردنی قازانجی پوخت (Net Profit)
        const monthCogsRow = db.prepare(`
            SELECT COALESCE(SUM(si.unit_cost * si.quantity), 0) as cogs
            FROM sale_items si
            JOIN sales s ON si.sale_id = s.id
            WHERE s.status != 'cancelled' AND strftime('%Y-%m', s.created_at) = strftime('%Y-%m', 'now', 'localtime')
        `).get() as any;

        const monthRevenue = Number(monthStats.total_amount) || 0;
        const monthCogs = Number(monthCogsRow.cogs) || 0;
        const grossProfit = Math.round((monthRevenue - monthCogs) * 100) / 100;

        const monthExpenses = db.prepare(`
            SELECT COALESCE(SUM(amount_usd), 0) as total_usd, COALESCE(SUM(amount_iqd), 0) as total_iqd
            FROM expenses
            WHERE strftime('%Y-%m', expense_date) = strftime('%Y-%m', 'now', 'localtime')
        `).get() as any;

        const rateRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('exchange_rate') as any;
        const exchangeRate = rateRow ? Number(rateRow.value) : 153000;
        const expenseUsdEquivalent = monthExpenses.total_usd + (monthExpenses.total_iqd / (exchangeRate / 100));
        const netProfit = grossProfit - expenseUsdEquivalent;

        // ٨. کاتی دانەوەی قیستەکان (داهاتوو و دواکەوتوو — یەکەمین قیستی نەدراوی هەر گرێبەستێک + هەموو دواکەوتووەکان)
        const upcomingInstallments = db.prepare(`
            SELECT
                'installment' as kind,
                ip.id as item_id,
                i.id as contract_id,
                i.sale_id,
                ip.installment_number,
                i.months_count,
                ip.due_date,
                ip.amount as scheduled_amount,
                COALESCE(ip.amount_paid, 0) as paid_so_far,
                ROUND(ip.amount - COALESCE(ip.amount_paid, 0), 2) as due_amount,
                i.remaining_balance as total_remaining,
                i.down_payment,
                ip.status as item_status,
                c.full_name as customer_name,
                c.phone as customer_phone,
                c.guarantor_name,
                COALESCE(p.name, (SELECT item_name FROM sale_items WHERE sale_id = i.sale_id LIMIT 1)) as title,
                CAST(julianday(date(ip.due_date)) - julianday(date('now', 'localtime')) AS INTEGER) as days_diff
            FROM installment_payments ip
            JOIN installments i ON ip.installment_id = i.id
            JOIN customers c ON i.customer_id = c.id
            LEFT JOIN phone_items pi ON i.phone_item_id = pi.id
            LEFT JOIN products p ON pi.product_id = p.id
            WHERE i.status = 'active'
              AND ip.status IN ('pending', 'partially_paid')
              AND (
                date(ip.due_date) <= date('now', 'localtime', '+30 days')
                OR ip.id = (
                    SELECT id FROM installment_payments
                    WHERE installment_id = i.id AND status IN ('pending', 'partially_paid')
                    ORDER BY installment_number ASC LIMIT 1
                )
              )
            ORDER BY date(ip.due_date) ASC
            LIMIT 25
        `).all() as any[];

        // ٩. کاتی دانەوەی قەرزە چالاکەکان
        const upcomingDebts = db.prepare(`
            SELECT
                'debt' as kind,
                d.id as item_id,
                d.id as contract_id,
                d.sale_id,
                NULL as installment_number,
                NULL as months_count,
                d.due_date,
                d.total_debt as scheduled_amount,
                d.paid_amount as paid_so_far,
                d.remaining_amount as due_amount,
                d.remaining_amount as total_remaining,
                d.paid_amount as down_payment,
                d.status as item_status,
                c.full_name as customer_name,
                c.phone as customer_phone,
                c.guarantor_name,
                s.invoice_no as title,
                CASE
                    WHEN d.due_date IS NOT NULL THEN CAST(julianday(date(d.due_date)) - julianday(date('now', 'localtime')) AS INTEGER)
                    ELSE 9999
                END as days_diff
            FROM debts d
            JOIN customers c ON d.customer_id = c.id
            JOIN sales s ON d.sale_id = s.id
            WHERE d.status = 'active' AND s.status != 'cancelled'
            ORDER BY CASE WHEN d.due_date IS NULL THEN 1 ELSE 0 END, date(d.due_date) ASC
            LIMIT 25
        `).all() as any[];

        // تێکەڵکردن و ڕیزکردن بەپێی نزیکترین/دواکەوتووترین کات
        const upcomingSchedules = [...upcomingInstallments, ...upcomingDebts].sort((a, b) => {
            const da = a.days_diff ?? 9999;
            const dbDiff = b.days_diff ?? 9999;
            return da - dbDiff;
        });

        const overdueDebtsCount = upcomingDebts.filter((d) => d.due_date && d.days_diff < 0).length;

        res.json({
            success: true,
            stats: {
                today: todayStats,
                month: monthStats,
                totalCustomerDebts: totalDebts.total_remaining,
                activeDebtsCount: totalDebts.active_count,
                activeInstallments: installmentStats,
                lowStockCount: lowStockProducts.length,
                overdueInstallmentsCount: overdueInstallmentsCount.count,
                overdueDebtsCount,
                financialSummary: {
                    monthRevenue,
                    grossProfit,
                    monthExpensesUsd: Math.round(expenseUsdEquivalent),
                    netProfit: Math.round(netProfit)
                }
            },
            lowStockProducts,
            upcomingSchedules
        });
    } catch (err: any) {
        res.status(500).json({ success: false, message: 'هەڵە لە وەرگرتنی ئامارەکانی داشبۆرد: ' + err.message });
    }
});

export default router;
