import React, { useState, useEffect } from 'react';
import { Debt } from '../types';
import { api } from '../api/client';
import {
  Search,
  FileText,
  MessageSquare,
  Calendar,
  History,
  X,
} from 'lucide-react';

interface DebtsViewProps {
  onViewReceipt: (saleId: number) => void;
}

export const DebtsView: React.FC<DebtsViewProps> = ({ onViewReceipt }) => {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed'>('active');
  const [searchQuery, setSearchQuery] = useState('');

  // مۆداڵی دانەوەی قەرز
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payNotes, setPayNotes] = useState('');
  const [showPayModal, setShowPayModal] = useState(false);

  // مۆداڵی مێژووی پارەدانەکانی قەرز
  const [historyDebt, setHistoryDebt] = useState<Debt | null>(null);
  const [debtPayments, setDebtPayments] = useState<any[]>([]);

  // گۆڕینی بەرواری دانەوەی قەرز
  const [editingDueDebtId, setEditingDueDebtId] = useState<number | null>(null);
  const [editingDueDate, setEditingDueDate] = useState('');

  useEffect(() => {
    loadDebts();
  }, [statusFilter]);

  async function loadDebts() {
    setLoading(true);
    try {
      const res = await api.getDebts({ status: statusFilter });
      if (res.success) {
        setDebts(res.debts);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleOpenPay = (debt: Debt) => {
    setSelectedDebt(debt);
    setPayAmount(debt.remaining_amount);
    setPayNotes('');
    setShowPayModal(true);
  };

  const handleExecutePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebt || Number(payAmount) <= 0) return;

    try {
      const res = await api.payDebt(selectedDebt.id, {
        amount: Number(payAmount),
        notes: payNotes,
      });

      if (res.success) {
        setShowPayModal(false);
        setSelectedDebt(null);
        loadDebts();
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە دانەوەی قەرز');
    }
  };

  const handleOpenHistory = async (debt: Debt) => {
    try {
      const res = await api.getDebtPayments(debt.id);
      if (res.success) {
        setHistoryDebt(debt);
        setDebtPayments(res.payments || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveDueDate = async (debtId: number) => {
    try {
      await api.updateDebtDueDate(debtId, editingDueDate || null);
      setEditingDueDebtId(null);
      loadDebts();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە گۆڕینی بەروار');
    }
  };

  const handleWhatsAppReminder = (debt: Debt) => {
    const rawPhone = String(debt.customer_phone || '').replace(/[^0-9]/g, '');
    if (!rawPhone) return;
    const cleanPhone = rawPhone.startsWith('07') ? '964' + rawPhone.slice(1) : rawPhone;
    const msg = encodeURIComponent(
      `سڵاو بەڕێز ${debt.customer_name}،\nلە دوکانی مۆبایلی «روئیا» ئاگادارت دەکەینەوە بڕی ($${debt.remaining_amount}) قەرزت لەسەر پسوولەی (${debt.invoice_no}) ماوە${debt.due_date ? ` (وادەی دانەوە: ${debt.due_date})` : ''}.\nسوپاس بۆ هاوکاریتان.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${msg}`, '_blank');
  };

  const filtered = debts.filter((d) => {
    const matchesSearch = searchQuery
      ? d.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.customer_phone?.includes(searchQuery) ||
        d.invoice_no?.includes(searchQuery)
      : true;
    return matchesSearch;
  });

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-950 text-slate-100">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">بەشی قەرزەکانی کڕیاران</h2>
          <p className="text-xs text-slate-400 mt-0.5">بەڕێوەبردنی قەرزەکان، بەرواری دانەوە، مێژووی پارەدانە بەشەکییەکان و بیرخستنەوەی واتسئەپ</p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors ${
              statusFilter === 'active' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            قەرزە ماوەکان
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors ${
              statusFilter === 'completed' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            تەواوبووەکان
          </button>
        </div>
      </div>

      <div className="relative sm:max-w-md">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="گەڕان بە ناوی کڕیار، مۆبایل یان ژمارەی پسوولە..."
          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 sm:py-2 pl-9 text-xs text-white focus:outline-none focus:border-indigo-500"
        />
        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* کارتی قەرزەکان بۆ مۆبایل */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">بارکردن...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            هیچ قەرزێک نەدۆزرایەوە.
          </div>
        ) : (
          filtered.map((d) => {
            const isOverdue = d.status === 'active' && d.due_date && d.due_date < todayStr;
            return (
              <div
                key={d.id}
                className={`bg-slate-900 border rounded-2xl p-3.5 space-y-2.5 text-xs ${
                  isOverdue ? 'border-rose-500/40 bg-rose-950/15' : 'border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-black text-white text-sm">{d.customer_name}</div>
                    <div className="text-[11px] text-slate-400 font-mono ltr-num">{d.customer_phone}</div>
                    <div className="text-[10px] text-indigo-400 font-mono mt-0.5">{d.invoice_no}</div>
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-black font-mono text-rose-400 ltr-num">${d.remaining_amount}</div>
                    <div className="text-[10px] text-slate-500">ماوەی قەرز</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-950/70 rounded-xl p-2 text-center">
                  <div>
                    <span className="text-[10px] text-slate-500 block">کۆی قەرز</span>
                    <span className="font-mono font-bold text-slate-200 ltr-num">${d.total_debt}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">دراو</span>
                    <span className="font-mono font-bold text-emerald-400 ltr-num">${d.paid_amount}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">وادە</span>
                    <span className={`font-mono text-[10px] ltr-num ${isOverdue ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>
                      {d.due_date || 'بێ وادە'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {d.status === 'active' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleOpenPay(d)}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold"
                      >
                        دانەوەی قەرز
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWhatsAppReminder(d)}
                        className="p-2.5 bg-emerald-500/15 text-emerald-400 rounded-xl"
                        title="واتسئەپ"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => handleOpenHistory(d)}
                    className={`${d.status !== 'active' ? 'flex-1 py-2 px-3 flex items-center justify-center gap-1.5 font-bold' : 'p-2.5'} bg-slate-800 text-sky-300 rounded-xl`}
                    title="مێژووی پارەدان"
                  >
                    <History className="w-4 h-4" />
                    {d.status !== 'active' && <span>مێژووی پارەدان</span>}
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewReceipt(d.sale_id)}
                    className={`${d.status !== 'active' ? 'flex-1 py-2 px-3 flex items-center justify-center gap-1.5 font-bold' : 'p-2.5'} bg-slate-800 text-slate-300 rounded-xl`}
                    title="پسوولە"
                  >
                    <FileText className="w-4 h-4" />
                    {d.status !== 'active' && <span>پسوولە</span>}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* خشتەی قەرزەکان (دێسکتۆپ) */}
      <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
              <tr>
                <th className="p-3.5">کڕیار</th>
                <th className="p-3.5">پسوولە</th>
                <th className="p-3.5">کۆی قەرز</th>
                <th className="p-3.5 text-emerald-400">دراو</th>
                <th className="p-3.5 text-rose-400">بڕی ماوە</th>
                <th className="p-3.5">وادەی دانەوە</th>
                <th className="p-3.5 text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-500">بارکردن...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500">
                    هیچ قەرزێک نەدۆزرایەوە.
                  </td>
                </tr>
              ) : (
                filtered.map((d) => {
                  const isOverdue = d.status === 'active' && d.due_date && d.due_date < todayStr;
                  return (
                    <tr key={d.id} className={`hover:bg-slate-850/60 transition-colors ${isOverdue ? 'bg-rose-950/20' : ''}`}>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-200">{d.customer_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5 ltr-num">{d.customer_phone}</div>
                      </td>
                      <td className="p-3.5 font-mono text-indigo-400 font-bold">
                        {d.invoice_no}
                        <span className="block text-[10px] text-slate-500 font-normal ltr-num">{d.created_at?.slice(0, 10)}</span>
                      </td>
                      <td className="p-3.5 font-bold font-mono text-slate-200 ltr-num">
                        ${d.total_debt}
                      </td>
                      <td className="p-3.5 font-bold font-mono text-emerald-400 ltr-num">
                        ${d.paid_amount}
                      </td>
                      <td className="p-3.5 font-black font-mono text-rose-400 text-sm ltr-num">
                        ${d.remaining_amount}
                      </td>
                      <td className="p-3.5 font-mono">
                        {editingDueDebtId === d.id ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="date"
                              value={editingDueDate}
                              onChange={(e) => setEditingDueDate(e.target.value)}
                              className="bg-slate-950 border border-indigo-500 rounded px-1.5 py-0.5 text-[11px] text-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveDueDate(d.id)}
                              className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-sans font-bold"
                            >
                              پاشەکەوت
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingDueDebtId(null)}
                              className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded text-[10px]"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <div>
                              <span className={`ltr-num ${isOverdue ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>
                                {d.due_date || 'دیاری نەکراوە'}
                              </span>
                              {isOverdue && (
                                <span className="block text-[10px] text-rose-400 font-sans font-bold">دواکەوتووە</span>
                              )}
                            </div>
                            {d.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDueDebtId(d.id);
                                  setEditingDueDate(d.due_date || '');
                                }}
                                className="p-1 text-slate-500 hover:text-indigo-400 rounded"
                                title="دیاریکردن یان گۆڕینی بەرواری دانەوە"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {d.status === 'active' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenPay(d)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] transition-colors"
                              >
                                دانەوەی قەرز
                              </button>
                              <button
                                type="button"
                                onClick={() => handleWhatsAppReminder(d)}
                                className="p-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 rounded-lg transition-colors"
                                title="بیرخستنەوە بە واتسئەپ"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenHistory(d)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 rounded-lg transition-colors"
                            title="مێژووی پارەدانەکان"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewReceipt(d.sale_id)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors"
                            title="بینینی پسوولە"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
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

      {/* مۆداڵی دانەوەی قەرز */}
      {showPayModal && selectedDebt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm max-h-[90dvh] overflow-y-auto p-5 shadow-2xl">
            <h3 className="text-sm font-black text-white mb-1">دانەوەی قەرزی کڕیار (تەواو یان بەشەکی)</h3>
            <p className="text-xs text-slate-400 mb-4">
              کڕیار: ({selectedDebt.customer_name}) | بڕی ماوە: <b className="text-rose-400">${selectedDebt.remaining_amount}</b>
            </p>

            <form onSubmit={handleExecutePayment} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">بڕی پارەی دانراو ($ USD):</label>
                <input
                  type="number"
                  required
                  min={0.5}
                  step="0.5"
                  max={selectedDebt.remaining_amount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 font-mono text-base font-bold text-emerald-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">تێبینی:</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="دانەوەی کاش..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-3.5 py-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-xl font-semibold"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold"
                >
                  تۆمارکردن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* مۆداڵی مێژووی پارەدانەکانی قەرز */}
      {historyDebt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <div>
                <h3 className="text-sm font-black text-white">مێژووی پارەدانی قەرز ({historyDebt.customer_name})</h3>
                <p className="text-[11px] text-slate-400">پسوولە: {historyDebt.invoice_no}</p>
              </div>
              <button type="button" onClick={() => setHistoryDebt(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {debtPayments.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">تا ئێستا هیچ پارەدانێکی دواتر تۆمار نەکراوە.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                {debtPayments.map((dp) => (
                  <div key={dp.id} className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="font-mono font-bold text-emerald-400 ltr-num">${dp.amount}</div>
                      {dp.notes && <div className="text-[10px] text-slate-400">{dp.notes}</div>}
                    </div>
                    <div className="text-left">
                      <div className="font-mono text-[11px] text-slate-300 ltr-num">{dp.payment_date?.slice(0, 16)}</div>
                      <div className="text-[10px] text-slate-500">{dp.cashier_name || 'ئەدمین'}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
