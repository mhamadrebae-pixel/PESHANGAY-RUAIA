import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import {
  TrendingUp,
  DollarSign,
  CreditCard,
  CalendarCheck,
  AlertTriangle,
  Package,
  ShoppingBag,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  MessageSquare,
  CalendarClock,
} from 'lucide-react';

interface DashboardViewProps {
  onNavigateTab: (type: any, title?: string) => void;
  onViewReceipt: (saleId: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'installment' | 'debt'>('all');

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await api.getDashboardStats();
        if (res.success) {
          setData(res);
        }
      } catch (err) {
        console.error('Error loading dashboard', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center p-12 text-slate-400 gap-2">
        <Clock className="w-6 h-6 animate-spin" />
        <span>ئامارەکان باردەکرێن...</span>
      </div>
    );
  }

  const stats = data?.stats || {};
  const today = stats.today || {};
  const fin = stats.financialSummary || {};
  const allSchedules: any[] = data?.upcomingSchedules || [];

  const filteredSchedules = allSchedules.filter((item) =>
    scheduleFilter === 'all' ? true : item.kind === scheduleFilter
  );

  const instScheduleCount = allSchedules.filter((s) => s.kind === 'installment').length;
  const debtScheduleCount = allSchedules.filter((s) => s.kind === 'debt').length;

  const handleQuickWhatsApp = (item: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const rawPhone = String(item.customer_phone || '').replace(/[^0-9]/g, '');
    if (!rawPhone) return;
    const cleanPhone = rawPhone.startsWith('07') ? '964' + rawPhone.slice(1) : rawPhone;
    const label = item.kind === 'installment' ? `قیستی مانگی ${item.installment_number}` : 'قەرزەکەت';
    const msg = encodeURIComponent(
      `سڵاو بەڕێز ${item.customer_name}،\nلە دوکانی مۆبایلی «روئیا» ئاگادارت دەکەینەوە کاتی دانەوەی ${label} (${item.due_date || 'بەم نزیکانە'}) بە بڕی ($${item.due_amount}).\nکۆی گشتی ماوە: $${item.total_remaining}\nسوپاس بۆ هاوکاریتان.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  };

  const renderDueBadge = (item: any) => {
    if (!item.due_date) {
      return (
        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-800 text-slate-400">
          بێ بەروار
        </span>
      );
    }
    const d = Number(item.days_diff);
    if (d < 0) {
      return (
        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
          دواکەوتووە {Math.abs(d)} ڕۆژ
        </span>
      );
    }
    if (d === 0) {
      return (
        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
          ئەمڕۆ وادەکەیەتی
        </span>
      );
    }
    if (d === 1) {
      return (
        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-300">
          سبەی ({item.due_date})
        </span>
      );
    }
    if (d <= 5) {
      return (
        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-sky-500/15 text-sky-300">
          دوای {d} ڕۆژ
        </span>
      );
    }
    return (
      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-slate-800 text-slate-300">
        دوای {d} ڕۆژ
      </span>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 sm:space-y-5 bg-slate-950 text-slate-100">
      {/* هێڵی سەرەوە: بەخێرهاتن و کورتەڕێیەکان */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">داشبۆردی سەرەکی دوکانی روئیا</h2>
          <p className="text-xs text-slate-400 mt-0.5">پوختەی فرۆشتن، کاتی قیست و قەرزەکان، و قازانجی دوکان بە وردی</p>
        </div>

        <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('pos', 'فرۆشتنی نوێ (POS)')}
            className="px-3.5 sm:px-4 py-2.5 sm:py-2 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>فرۆشتنی نوێ (POS)</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('inventory', 'کۆگا و مۆبایلەکان')}
            className="px-3.5 py-2.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 transition-colors text-center whitespace-nowrap"
          >
            زیادکردنی کاڵا
          </button>
        </div>
      </div>

      {/* کارتی ئاگاداری کەمی کاڵا و قیست/قەرزی دواکەوتوو */}
      {(stats.lowStockCount > 0 || stats.overdueInstallmentsCount > 0 || stats.overdueDebtsCount > 0) && (
        <div className="flex flex-col md:flex-row gap-3">
          {stats.lowStockCount > 0 && (
            <div
              onClick={() => onNavigateTab('inventory', 'کۆگا و مۆبایلەکان')}
              className="flex-1 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-amber-500/15 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-amber-200">ئاگاداری کەمی کۆگا</h4>
                  <p className="text-[11px] text-amber-300/80">({stats.lowStockCount}) کاڵا لە سنوری کەمبوونەوەدان</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-amber-400" />
            </div>
          )}

          {(stats.overdueInstallmentsCount > 0 || stats.overdueDebtsCount > 0) && (
            <div
              onClick={() => onNavigateTab(stats.overdueInstallmentsCount > 0 ? 'installments' : 'debts')}
              className="flex-1 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center justify-between cursor-pointer hover:bg-rose-500/15 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-rose-200">ئاگاداری دواکەوتنی قەرز و قیست</h4>
                  <p className="text-[11px] text-rose-300/80">
                    {stats.overdueInstallmentsCount > 0 ? `(${stats.overdueInstallmentsCount}) قیست ` : ''}
                    {stats.overdueDebtsCount > 0 ? `(${stats.overdueDebtsCount}) قەرز ` : ''}
                    وادەکەیان تێپەڕیوە
                  </p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-rose-400" />
            </div>
          )}
        </div>
      )}

      {/* کارتی ئامارە سەرەکییەکان (Key Metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* فرۆشتنی ئەمڕۆ */}
        <div className="bg-slate-900 border border-slate-800 p-3 sm:p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-[11px] sm:text-xs font-medium mb-2 gap-1">
            <span className="truncate">فرۆشتنی ئەمڕۆ</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-white font-mono ltr-num">
            ${today.total_amount?.toLocaleString() || 0}
          </div>
          <div className="mt-2 text-[10px] sm:text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-1">
            <span>کاش: <b className="font-mono ltr-num">${today.cash_total || 0}</b></span>
            <span>ژمارە: {today.count || 0}</span>
          </div>
        </div>

        {/* قیستە چالاکەکان */}
        <div
          onClick={() => onNavigateTab('installments')}
          className="bg-slate-900 border border-slate-800 hover:border-sky-500/40 p-3 sm:p-4 rounded-2xl relative overflow-hidden cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 text-[11px] sm:text-xs font-medium mb-2 gap-1">
            <span className="truncate">قیستە چالاکەکان</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-white font-mono ltr-num">
            ${stats.activeInstallments?.total_remaining?.toLocaleString() || 0}
          </div>
          <div className="mt-2 text-[10px] sm:text-[11px] text-slate-400 flex items-center justify-between gap-1">
            <span className="truncate">لای کڕیاران</span>
            <span className="font-bold text-sky-400 shrink-0">{stats.activeInstallments?.active_count || 0} گرێبەست</span>
          </div>
        </div>

        {/* قەرزی کڕیاران */}
        <div
          onClick={() => onNavigateTab('debts')}
          className="bg-slate-900 border border-slate-800 hover:border-rose-500/40 p-3 sm:p-4 rounded-2xl relative overflow-hidden cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-slate-400 text-[11px] sm:text-xs font-medium mb-2 gap-1">
            <span className="truncate">قەرزی کڕیاران</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-rose-500/15 text-rose-400 flex items-center justify-center shrink-0">
              <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-white font-mono ltr-num">
            ${stats.totalCustomerDebts?.toLocaleString() || 0}
          </div>
          <div className="mt-2 text-[10px] sm:text-[11px] text-slate-400 flex items-center justify-between gap-1">
            <span className="truncate">قەرزی نەدراوە</span>
            <span className="font-bold text-rose-400 shrink-0">{stats.activeDebtsCount || 0} قەرز</span>
          </div>
        </div>

        {/* قازانجی پوختەی ئەم مانگە */}
        <div className="bg-gradient-to-br from-emerald-950/60 to-slate-900 border border-emerald-800/40 p-3 sm:p-4 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between text-emerald-400 text-[11px] sm:text-xs font-semibold mb-2 gap-1">
            <span className="truncate">قازانجی مانگ</span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
              <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono ltr-num">
            ${fin.netProfit?.toLocaleString() || 0}
          </div>
          <div className="mt-2 text-[10px] sm:text-[11px] text-emerald-300/80 flex flex-wrap items-center justify-between gap-1">
            <span>فرۆش: <b className="font-mono ltr-num">${fin.grossProfit || 0}</b></span>
            <span>خەرجی: <b className="font-mono ltr-num">-${fin.monthExpensesUsd || 0}</b></span>
          </div>
        </div>
      </div>

      {/* دوو بەشی خوارەوە: کاتی قەرز و قیستەکان (بەشی سەرەکی) + کاڵا کەمبووەکان */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* کارتی سەرەکی: خشتە و کاتی دانەوەی قەرز و قیستەکان */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 mb-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-sky-400 shrink-0" />
              <h3 className="text-sm font-black text-white">کاتی دانەوەی قەرز و قیستەکان</h3>
            </div>

            {/* فلتەری ناوخۆیی */}
            <div className="w-full sm:w-auto grid grid-cols-3 sm:flex items-center gap-1 bg-slate-950 border border-slate-800 p-0.5 rounded-xl text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setScheduleFilter('all')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  scheduleFilter === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                هەمووی ({allSchedules.length})
              </button>
              <button
                type="button"
                onClick={() => setScheduleFilter('installment')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  scheduleFilter === 'installment' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                قیست ({instScheduleCount})
              </button>
              <button
                type="button"
                onClick={() => setScheduleFilter('debt')}
                className={`px-2.5 py-1 rounded-lg transition-colors ${
                  scheduleFilter === 'debt' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                قەرز ({debtScheduleCount})
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {filteredSchedules.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400 flex flex-col items-center">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mb-2" />
                <span className="font-bold text-slate-200">هیچ قەرز یان قیستێکی چاوەڕوانکراو نییە.</span>
                <span className="text-[11px] text-slate-500 mt-0.5">
                  هەر کاتێک فرۆشتن بە قیست یان قەرز تۆمار بکەیت، کاتی دانەوەکانی ڕاستەوخۆ لێرە دەردەکەون.
                </span>
              </div>
            ) : (
              filteredSchedules.map((item) => {
                const isInst = item.kind === 'installment';
                const isOverdue = item.due_date && Number(item.days_diff) < 0;
                const isPartial = item.item_status === 'partially_paid';

                return (
                  <div
                    key={`${item.kind}-${item.item_id}`}
                    onClick={() => onNavigateTab(isInst ? 'installments' : 'debts')}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                      isOverdue
                        ? 'bg-rose-950/25 border-rose-500/35 hover:bg-rose-950/40'
                        : 'bg-slate-950/70 border-slate-800/90 hover:border-indigo-500/40'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isInst
                              ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {isInst ? `قیست • مانگی ${item.installment_number}/${item.months_count}` : 'قەرزی ئاسایی'}
                        </span>
                        <span className="font-bold text-white">{item.customer_name}</span>
                        <span className="text-[11px] font-mono text-slate-400 ltr-num">{item.customer_phone}</span>
                        {renderDueBadge(item)}
                      </div>

                      <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        <span>کاڵا/پسوولە: <b className="text-slate-300">{item.title || '—'}</b></span>
                        {item.due_date && (
                          <span>بەرواری دانەوە: <b className="font-mono text-slate-200 ltr-num">{item.due_date}</b></span>
                        )}
                        {isPartial && (
                          <span className="text-amber-300 font-bold">
                            (بەشەکی: <span className="font-mono ltr-num">${item.paid_so_far}</span> لە <span className="font-mono ltr-num">${item.scheduled_amount}</span> دراوە)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-left">
                        <div className="text-sm font-black font-mono text-emerald-400 ltr-num">
                          ${item.due_amount}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          کۆی ماوە: <span className="font-mono ltr-num">${item.total_remaining}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleQuickWhatsApp(item, e)}
                        className="p-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 rounded-lg transition-colors"
                        title="ناردنی بیرخستنەوە بە واتسئەپ"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* کاڵاکانی کەمی کۆگا */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="text-sm font-bold text-white">کاڵاکانی سنوری کەمبوونەوە</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory', 'کۆگا و مۆبایلەکان')}
              className="text-xs text-amber-400 hover:text-amber-300 font-medium transition-colors whitespace-nowrap shrink-0"
            >
              بەشی کۆگا
            </button>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data?.lowStockProducts?.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400 flex flex-col items-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mb-2" />
                <span>کۆگا لە دۆخێکی نایاب دایە و هیچ کاڵایەک کەم نییە.</span>
              </div>
            ) : (
              data?.lowStockProducts?.map((p: any) => (
                <div key={p.id} className="p-2.5 bg-slate-950/60 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs">
                  <div>
                    <h4 className="font-bold text-slate-200">{p.name}</h4>
                    <span className="text-[10px] text-slate-400">{p.brand} {p.model || ''}</span>
                  </div>
                  <div className="text-left">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-black bg-rose-500/20 text-rose-400">
                      مەخزەن: {p.stock_quantity}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
