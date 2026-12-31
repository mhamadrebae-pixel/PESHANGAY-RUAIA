import React, { useState, useEffect } from 'react';
import { Sale } from '../types';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  FileText,
  Search,
  Printer,
  RotateCcw,
  Calendar,
  Banknote,
  CreditCard,
  CalendarCheck,
  XCircle,
  RefreshCw,
} from 'lucide-react';

interface SalesViewProps {
  onViewReceipt: (saleId: number) => void;
  onSaleUpdated?: () => void;
}

export const SalesView: React.FC<SalesViewProps> = ({ onViewReceipt, onSaleUpdated }) => {
  const { isAdmin } = useAuth();
  const [sales, setSales] = useState<(Sale & { items_count?: number })[]>([]);
  const [loading, setLoading] = useState(true);

  const [saleType, setSaleType] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // مۆداڵی گەڕاندنەوە / هەڵوەشاندنەوە
  const [cancellingSale, setCancellingSale] = useState<Sale | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  useEffect(() => {
    loadSales();
  }, [saleType, startDate, endDate]);

  async function loadSales(override?: { saleType?: string; startDate?: string; endDate?: string; search?: string }) {
    setLoading(true);
    try {
      const res = await api.getSales({
        sale_type: override?.saleType !== undefined ? override.saleType : saleType,
        start_date: override?.startDate !== undefined ? override.startDate : startDate,
        end_date: override?.endDate !== undefined ? override.endDate : endDate,
        search: override?.search !== undefined ? override.search : searchQuery,
      });
      if (res.success) {
        setSales(res.sales || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadSales();
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingSale) return;
    setSubmittingCancel(true);
    try {
      const res = await api.cancelSale(cancellingSale.id, cancelReason);
      if (res.success) {
        setCancellingSale(null);
        setCancelReason('');
        loadSales();
        onSaleUpdated?.();
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە هەڵوەشاندنەوەی پسوولە');
    } finally {
      setSubmittingCancel(false);
    }
  };

  const activeSales = sales.filter((s) => s.status !== 'cancelled');
  const totalAmount = activeSales.reduce((sum, s) => sum + (s.final_total || 0), 0);
  const totalPaid = activeSales.reduce((sum, s) => sum + (s.paid_amount || 0), 0);
  const totalRemaining = activeSales.reduce((sum, s) => sum + (s.remaining_amount || 0), 0);

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-950 text-slate-100">
      {/* هێڵی سەرەوە */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">تۆماری پسوولە و فرۆشتنەکان</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            بینینی هەموو پسوولەکانی کاش، قەرز، و قیست؛ دووبارە چاپکردنەوە و گەڕاندنەوەی کاڵا بۆ کۆگا
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadSales()}
          className="px-3.5 py-2.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>نوێکردنەوە</span>
        </button>
      </div>

      {/* کارتەکانی پوختە */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-slate-400 block mb-1">ژمارەی پسوولە چالاکەکان</span>
          <span className="text-xl font-black text-white font-mono">{activeSales.length}</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-slate-400 block mb-1">کۆی گشتی فرۆش</span>
          <span className="text-xl font-black text-indigo-400 font-mono">${totalAmount.toLocaleString()}</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-slate-400 block mb-1">کۆی پارەی وەرگیراو</span>
          <span className="text-xl font-black text-emerald-400 font-mono">${totalPaid.toLocaleString()}</span>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl">
          <span className="text-slate-400 block mb-1">کۆی ماوە (قەرز و قیست)</span>
          <span className="text-xl font-black text-rose-400 font-mono">${totalRemaining.toLocaleString()}</span>
        </div>
      </div>

      {/* فلتەرەکان */}
      <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2 text-xs">
        <form onSubmit={handleSearchSubmit} className="relative sm:col-span-2 lg:flex-1 lg:min-w-[220px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="گەڕان بە پسوولە، کڕیار، مۆبایل یان IMEI..."
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:py-2 pl-8 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </form>

        <select
          value={saleType}
          onChange={(e) => setSaleType(e.target.value)}
          className="w-full lg:w-auto bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:py-2 text-xs text-slate-200 focus:outline-none"
        >
          <option value="">هەموو جۆرەکان</option>
          <option value="cash">کاش (Cash)</option>
          <option value="debt">قەرز (Debt)</option>
          <option value="installment">قیست (Installment)</option>
        </select>

        <div className="grid grid-cols-2 gap-1.5 lg:flex lg:items-center">
          <label className="flex flex-col lg:flex-row lg:items-center gap-1">
            <span className="text-[10px] text-slate-400 font-semibold lg:hidden">لە بەرواری:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-2 py-2 sm:py-1.5 text-xs text-slate-200 font-mono"
              title="لە بەرواری"
            />
          </label>
          <label className="flex flex-col lg:flex-row lg:items-center gap-1">
            <span className="text-[10px] text-slate-400 font-semibold lg:hidden">بۆ بەرواری:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-2 py-2 sm:py-1.5 text-xs text-slate-200 font-mono"
              title="بۆ بەرواری"
            />
          </label>
        </div>

        {(saleType || startDate || endDate || searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setSaleType('');
              setStartDate('');
              setEndDate('');
              setSearchQuery('');
              loadSales({ saleType: '', startDate: '', endDate: '', search: '' });
            }}
            className="w-full lg:w-auto px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold"
          >
            پاککردنەوە
          </button>
        )}
      </div>

      {/* کارتی پسوولەکان بۆ مۆبایل */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            بارکردن...
          </div>
        ) : sales.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            هیچ پسوولەیەک نەدۆزرایەوە.
          </div>
        ) : (
          sales.map((s) => {
            const isCancelled = s.status === 'cancelled';
            return (
              <div
                key={s.id}
                className={`bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 text-xs ${isCancelled ? 'opacity-65 border-rose-900/50' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-black text-indigo-400">{s.invoice_no}</span>
                      {isCancelled && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          هەڵوەشێنراوە
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-white mt-0.5">{s.customer_name || 'کڕیاری کاش'}</div>
                    <div className="text-[10px] text-slate-500 font-mono ltr-num">{s.created_at?.slice(0, 16)}</div>
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-black font-mono text-white ltr-num">${s.final_total}</div>
                    <span className="text-[10px] text-slate-400">
                      {s.sale_type === 'cash' ? 'کاش' : s.sale_type === 'debt' ? 'قەرز' : 'قیست'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 bg-slate-950/70 rounded-xl p-2 text-center">
                  <div>
                    <span className="text-[10px] text-slate-500 block">دراو</span>
                    <span className="font-mono font-bold text-emerald-400 ltr-num">${s.paid_amount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">ماوە</span>
                    <span className="font-mono font-bold text-rose-400 ltr-num">${s.remaining_amount}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onViewReceipt(s.id)}
                    className="flex-1 py-2 bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 rounded-xl font-bold flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>بینین و چاپی پسوولە</span>
                  </button>
                  {isAdmin && !isCancelled && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancellingSale(s);
                        setCancelReason('');
                      }}
                      className="p-2 bg-rose-500/15 text-rose-400 rounded-xl"
                      title="گەڕاندنەوە"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* خشتەی پسوولەکان (دێسکتۆپ) */}
      <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
              <tr>
                <th className="p-3.5">ژمارەی پسوولە</th>
                <th className="p-3.5">کڕیار</th>
                <th className="p-3.5">جۆر</th>
                <th className="p-3.5 text-left">کۆی کۆتایی</th>
                <th className="p-3.5 text-left text-emerald-400">دراو</th>
                <th className="p-3.5 text-left text-rose-400">ماوە</th>
                <th className="p-3.5">بەروار و کاشێر</th>
                <th className="p-3.5">دۆخ</th>
                <th className="p-3.5 text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {sales.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-slate-500">
                    هیچ پسوولەیەک نەدۆزرایەوە.
                  </td>
                </tr>
              ) : (
                sales.map((s) => {
                  const isCancelled = s.status === 'cancelled';
                  return (
                    <tr
                      key={s.id}
                      className={`hover:bg-slate-850/60 transition-colors ${isCancelled ? 'opacity-50 line-through' : ''}`}
                    >
                      <td className="p-3.5 font-mono font-bold text-indigo-400">
                        {s.invoice_no}
                        {s.items_count ? (
                          <span className="block text-[10px] text-slate-500 font-sans">
                            {s.items_count} کاڵا
                          </span>
                        ) : null}
                      </td>

                      <td className="p-3.5">
                        <div className="font-bold text-slate-200">{s.customer_name || 'کڕیاری کاش'}</div>
                        {s.customer_phone && (
                          <div className="text-[10px] text-slate-400 font-mono">{s.customer_phone}</div>
                        )}
                      </td>

                      <td className="p-3.5">
                        {s.sale_type === 'cash' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400">
                            <Banknote className="w-3 h-3" /> کاش
                          </span>
                        )}
                        {s.sale_type === 'debt' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-400">
                            <CreditCard className="w-3 h-3" /> قەرز
                          </span>
                        )}
                        {s.sale_type === 'installment' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-300">
                            <CalendarCheck className="w-3 h-3" /> قیست
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 text-left font-mono font-black text-white">
                        ${s.final_total}
                      </td>

                      <td className="p-3.5 text-left font-mono font-bold text-emerald-400">
                        ${s.paid_amount}
                      </td>

                      <td className="p-3.5 text-left font-mono font-bold text-rose-400">
                        ${s.remaining_amount}
                      </td>

                      <td className="p-3.5">
                        <div className="font-mono text-slate-300">{s.created_at?.slice(0, 16)}</div>
                        <div className="text-[10px] text-slate-500">{s.cashier_name || 'ئەدمین'}</div>
                      </td>

                      <td className="p-3.5">
                        {isCancelled ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-rose-400">
                            <XCircle className="w-3 h-3" /> هەڵوەشێنراوە
                          </span>
                        ) : s.status === 'completed' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400">
                            تەواوبووە
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300">
                            ماوەی تێدایە
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(s.id)}
                            className="px-2.5 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 rounded-lg font-bold text-[11px] flex items-center gap-1 transition-colors"
                            title="بینین و چاپکردنەوەی پسوولە"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>پسوولە</span>
                          </button>

                          {isAdmin && !isCancelled && (
                            <button
                              type="button"
                              onClick={() => {
                                setCancellingSale(s);
                                setCancelReason('');
                              }}
                              className="p-1.5 bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 rounded-lg transition-colors"
                              title="گەڕاندنەوە و هەڵوەشاندنەوەی پسوولە"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* مۆداڵی گەڕاندنەوەی پسوولە */}
      {cancellingSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 shadow-2xl">
            <h3 className="text-sm font-black text-rose-400 mb-1 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" />
              <span>هەڵوەشاندنەوە و گەڕاندنەوەی پسوولە ({cancellingSale.invoice_no})</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              لە کاتی هەڵوەشاندنەوەدا، هەموو کاڵاکان و ئامێرەکانی IMEI دەگەڕێنەوە ناو کۆگا و قەرز/قیستی ئەم پسوولەیە هەڵدەوەشێتەوە و لە ئەرشیف تۆمار دەکرێت.
            </p>

            <form onSubmit={handleConfirmCancel} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">هۆکاری گەڕاندنەوە:</label>
                <input
                  type="text"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="بۆ نموونە: کڕیار ئامێرەکەی گەڕاندەوە یان هەڵەی تۆمارکردن..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setCancellingSale(null)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl font-semibold"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="submit"
                  disabled={submittingCancel}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-xl font-bold"
                >
                  {submittingCancel ? 'جێبەجێدەکرێت...' : 'دڵنیام، هەڵیبوەشێنەرەوە'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
