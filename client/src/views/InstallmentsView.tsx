import React, { useState, useEffect } from 'react';
import { Installment, InstallmentPayment } from '../types';
import { api } from '../api/client';
import {
  Search,
  CheckCircle,
  FileText,
  MessageSquare,
  X,
  Calendar,
  Clock,
} from 'lucide-react';

interface InstallmentsViewProps {
  onViewReceipt: (saleId: number) => void;
}

export const InstallmentsView: React.FC<InstallmentsViewProps> = ({ onViewReceipt }) => {
  const [installments, setInstallments] = useState<(Installment & { paid_months_count?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'overdue' | 'completed'>('active');
  const [searchQuery, setSearchQuery] = useState('');

  // مۆداڵی بینینی گرێبەست و خشتەی مانگەکان
  const [selectedInstallment, setSelectedInstallment] = useState<any>(null);
  const [installmentPayments, setInstallmentPayments] = useState<InstallmentPayment[]>([]);
  const [showContractModal, setShowContractModal] = useState(false);

  // مۆداڵی وەرگرتنی پارەی قیست (تەواو یان بەشەکی)
  const [payingPayment, setPayingPayment] = useState<InstallmentPayment | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payNotes, setPayNotes] = useState('');
  const [showPayModal, setShowPayModal] = useState(false);

  // گۆڕینی بەرواری مانگێک
  const [reschedulingPaymentId, setReschedulingPaymentId] = useState<number | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');

  useEffect(() => {
    loadInstallments();
  }, [statusFilter]);

  async function loadInstallments() {
    setLoading(true);
    try {
      const paramStatus = statusFilter === 'all' ? '' : statusFilter;
      const res = await api.getInstallments({ status: paramStatus });
      if (res.success) {
        setInstallments(res.installments);
      }
    } catch (err) {
      console.error('Failed to load installments', err);
    } finally {
      setLoading(false);
    }
  }

  const refreshSelectedContract = async (instId: number) => {
    const updated = await api.getInstallment(instId);
    if (updated.success) {
      setSelectedInstallment(updated.installment);
      setInstallmentPayments(updated.payments);
    }
  };

  const handleOpenContract = async (inst: Installment) => {
    try {
      await refreshSelectedContract(inst.id);
      setShowContractModal(true);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenPay = (payment: InstallmentPayment) => {
    const alreadyPaid = Number(payment.amount_paid) || 0;
    const remForMonth = Math.max(0, Math.round((payment.amount - alreadyPaid) * 100) / 100);
    setPayingPayment(payment);
    setPayAmount(remForMonth);
    setPayNotes('');
    setShowPayModal(true);
  };

  const handleExecutePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingPayment || Number(payAmount) <= 0) return;

    try {
      const res = await api.payInstallmentPayment(payingPayment.id, {
        amount: Number(payAmount),
        notes: payNotes,
      });

      if (res.success) {
        setShowPayModal(false);
        setPayingPayment(null);
        if (selectedInstallment) {
          await refreshSelectedContract(selectedInstallment.id);
        }
        loadInstallments();
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە وەرگرتنی قیست');
    }
  };

  const handleSaveReschedule = async (paymentId: number) => {
    if (!rescheduleDate) return;
    try {
      await api.rescheduleInstallmentPayment(paymentId, rescheduleDate);
      setReschedulingPaymentId(null);
      if (selectedInstallment) {
        await refreshSelectedContract(selectedInstallment.id);
      }
      loadInstallments();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە گۆڕینی بەروار');
    }
  };

  const handleWhatsAppReminder = (inst: Installment) => {
    const rawPhone = inst.customer_phone.replace(/[^0-9]/g, '');
    const cleanPhone = rawPhone.startsWith('07') ? '964' + rawPhone.slice(1) : rawPhone;

    const message = encodeURIComponent(
      `سڵاو بەڕێز ${inst.customer_name}،\nئاگادارت دەکەینەوە لە دوکانی (روئیا) کاتی پێدانی قیستی مانگانەت (${inst.next_due_date || 'بەم نزیکانە'}) بە بڕی ($${inst.monthly_payment}).\nبڕی گشتی ماوە: $${inst.remaining_balance}\nسوپاس بۆ هاوکاریتان.`
    );

    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  const filtered = installments.filter((i) => {
    const matchesSearch = searchQuery
      ? i.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.customer_phone?.includes(searchQuery) ||
        i.imei_1?.includes(searchQuery) ||
        i.product_name?.toLowerCase().includes(searchQuery.toLowerCase())
      : true;
    return matchesSearch;
  });

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-950 text-slate-100">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">بەڕێوەبردنی قیستەکان و گرێبەست</h2>
          <p className="text-xs text-slate-400 mt-0.5">بەدواداچوونی وردی قیستەکانی مانگانە، پارەدانی بەشەکی، گۆڕینی وادە و بیرخستنەوەی واتسئەپ</p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors ${
              statusFilter === 'active' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            چالاکەکان
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('overdue')}
            className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors ${
              statusFilter === 'overdue' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            دواکەوتووەکان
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
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors ${
              statusFilter === 'all' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            هەمووی
          </button>
        </div>
      </div>

      <div className="relative sm:max-w-md">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="گەڕان بە ناوی کڕیار، ژمارە مۆبایل، یان IMEI..."
          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 sm:py-2 pl-9 text-xs text-white focus:outline-none focus:border-indigo-500"
        />
        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3 sm:top-2.5" />
      </div>

      {/* کارتی قیستەکان بۆ مۆبایل */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">بارکردن...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            هیچ قیستێک بەپێی ئەم فلتەرە نەدۆزرایەوە.
          </div>
        ) : (
          filtered.map((inst) => {
            const isCompleted = inst.status === 'completed';
            return (
              <div key={inst.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-black text-white text-sm">{inst.customer_name}</div>
                    <div className="text-[11px] text-slate-400 font-mono ltr-num">{inst.customer_phone}</div>
                    <div className="text-[11px] text-indigo-300 mt-0.5">{inst.product_name}</div>
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-black font-mono text-rose-400 ltr-num">${inst.remaining_balance}</div>
                    <div className="text-[10px] text-slate-500">ماوەی گشتی</div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-950/70 rounded-xl p-2 text-center">
                  <div>
                    <span className="text-[10px] text-slate-500 block">پێشەکی</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {inst.down_payment > 0 ? `$${inst.down_payment}` : 'بێ پێشەکی'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">مانگانە</span>
                    <span className="font-mono font-bold text-sky-400 ltr-num">${inst.monthly_payment}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">وادە</span>
                    <span className="font-mono text-slate-300 text-[10px] ltr-num">
                      {isCompleted ? 'تەواوبوو' : inst.next_due_date || '—'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenContract(inst)}
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>خشتە و پارەدان</span>
                  </button>
                  {!isCompleted && (
                    <button
                      type="button"
                      onClick={() => handleWhatsAppReminder(inst)}
                      className="p-2.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 rounded-xl"
                      title="بیرخستنەوە بە واتسئەپ"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* خشتەی قیستەکان (دێسکتۆپ) */}
      <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
              <tr>
                <th className="p-3.5">کڕیار و کەفیل</th>
                <th className="p-3.5">ئامێر و IMEI</th>
                <th className="p-3.5">کۆی قیست</th>
                <th className="p-3.5 text-emerald-400">پێشەکی</th>
                <th className="p-3.5 text-rose-400">بڕی ماوە</th>
                <th className="p-3.5 text-sky-400">قیستی مانگانە</th>
                <th className="p-3.5">وادەی داهاتوو</th>
                <th className="p-3.5 text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-slate-500">بارکردن...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-slate-500">
                    هیچ قیستێک بەپێی ئەم فلتەرە نەدۆزرایەوە.
                  </td>
                </tr>
              ) : (
                filtered.map((inst) => {
                  const isCompleted = inst.status === 'completed';
                  return (
                    <tr key={inst.id} className="hover:bg-slate-850/60 transition-colors">
                      <td className="p-3.5">
                        <div className="font-bold text-slate-200">{inst.customer_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5 ltr-num">{inst.customer_phone}</div>
                        {inst.guarantor_name && (
                          <div className="text-[10px] text-indigo-300 mt-0.5">
                            کەفیل: {inst.guarantor_name} (<span className="ltr-num font-mono">{inst.guarantor_phone}</span>)
                          </div>
                        )}
                      </td>

                      <td className="p-3.5">
                        <div className="font-bold text-slate-200">{inst.product_name}</div>
                        {inst.imei_1 && (
                          <div className="text-[10px] text-slate-400 font-mono">IMEI: {inst.imei_1}</div>
                        )}
                      </td>

                      <td className="p-3.5 font-bold font-mono text-slate-200 ltr-num">
                        ${inst.installment_price}
                      </td>

                      <td className="p-3.5 font-bold font-mono">
                        {inst.down_payment > 0 ? (
                          <span className="text-emerald-400 ltr-num">${inst.down_payment}</span>
                        ) : (
                          <span className="text-[10px] bg-amber-500/15 text-amber-300 px-2 py-0.5 rounded-full font-sans">
                            بێ پێشەکی
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 font-black font-mono text-rose-400 text-sm ltr-num">
                        ${inst.remaining_balance}
                      </td>

                      <td className="p-3.5 font-bold font-mono text-sky-400">
                        <span className="ltr-num">${inst.monthly_payment}</span>
                        <span className="text-[10px] text-slate-500 block font-sans">
                          {inst.paid_months_count || 0} / {inst.months_count} مانگ دراوە
                        </span>
                      </td>

                      <td className="p-3.5 font-mono">
                        {isCompleted ? (
                          <span className="text-emerald-400 font-bold font-sans">تەواوکراوە</span>
                        ) : (
                          <div>
                            <span className="text-slate-300 font-semibold ltr-num">{inst.next_due_date || '—'}</span>
                            {Number(inst.overdue_count) > 0 && (
                              <span className="block text-[10px] text-rose-400 font-bold font-sans">
                                دواکەوتووە ({inst.overdue_count})
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {!isCompleted && (
                            <button
                              type="button"
                              onClick={() => handleWhatsAppReminder(inst)}
                              className="p-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 rounded-lg transition-colors"
                              title="ناردنی بیرخستنەوە بە واتسئەپ"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenContract(inst)}
                            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-semibold flex items-center gap-1 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5 text-indigo-400" />
                            <span>خشتە و پارەدان</span>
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

      {/* مۆداڵی تەواوی گرێبەست و مانگەکان */}
      {showContractModal && selectedInstallment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-3xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[90dvh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3 gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-white truncate">
                  خشتەی وردی قیستی ({selectedInstallment.customer_name})
                </h3>
                <p className="text-[11px] text-slate-400">
                  ئامێر: {selectedInstallment.product_name} | پێشەکی: {selectedInstallment.down_payment > 0 ? `$${selectedInstallment.down_payment}` : 'بێ پێشەکی'} | کۆی ماوە: <b className="text-rose-400">${selectedInstallment.remaining_balance}</b>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowContractModal(false)}
                className="p-1.5 text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 mb-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">کڕیار:</span>
                <span className="font-bold text-white">{selectedInstallment.customer_name}</span>
                <span className="block font-mono text-slate-400 text-[11px] ltr-num">{selectedInstallment.customer_phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">کەفیل:</span>
                <span className="font-bold text-white">{selectedInstallment.guarantor_name || 'نییە'}</span>
                <span className="block font-mono text-slate-400 text-[11px] ltr-num">{selectedInstallment.guarantor_phone || '—'}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">کۆی قیست / پێشەکی:</span>
                <span className="font-mono font-bold text-indigo-300 ltr-num">${selectedInstallment.installment_price}</span>
                <span className="block text-[11px] text-emerald-400 font-mono">
                  پێشەکی: ${selectedInstallment.down_payment}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">قیستی مانگانە / ماوە:</span>
                <span className="font-mono font-bold text-sky-400 ltr-num">${selectedInstallment.monthly_payment}</span>
                <span className="block text-[11px] text-rose-400 font-mono font-bold">
                  ماوە: ${selectedInstallment.remaining_balance}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto mb-3">
              {/* کارتی مانگەکان بۆ مۆبایل */}
              <div className="md:hidden space-y-2">
                {installmentPayments.map((p) => {
                  const isPaid = p.status === 'paid';
                  const isPartial = p.status === 'partially_paid';
                  const paidSoFar = Number(p.amount_paid) || 0;
                  const remMonth = Math.max(0, Math.round((p.amount - paidSoFar) * 100) / 100);
                  const isLate = !isPaid && p.due_date < todayStr;

                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border text-xs space-y-2 ${
                        isPaid
                          ? 'bg-emerald-950/20 border-emerald-800/40'
                          : isLate
                          ? 'bg-rose-950/20 border-rose-800/40'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">مانگی <span className="font-mono ltr-num">{p.installment_number}</span></span>
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-bold text-[11px]">
                            <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>دراوە</span>
                            <span className="font-mono ltr-num">({p.paid_date?.slice(0, 10)})</span>
                          </span>
                        ) : isPartial ? (
                          <span className="inline-flex items-center gap-1 text-amber-300 font-bold text-[11px]">
                            <Clock className="w-3.5 h-3.5" />
                            بەشێکی دراوە
                          </span>
                        ) : isLate ? (
                          <span className="text-rose-400 font-bold text-[11px]">دواکەوتووە</span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">نەدراوە</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-slate-400">وادە:</span>
                          {reschedulingPaymentId === p.id ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <input
                                type="date"
                                value={rescheduleDate}
                                onChange={(e) => setRescheduleDate(e.target.value)}
                                className="bg-slate-900 border border-indigo-500 rounded px-2 py-1 text-[11px] text-white"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveReschedule(p.id)}
                                className="px-2.5 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold"
                              >
                                پاشەکەوت
                              </button>
                              <button
                                type="button"
                                onClick={() => setReschedulingPaymentId(null)}
                                className="px-2 py-1 bg-slate-800 text-slate-300 rounded text-[11px]"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className={`font-mono ltr-num ${isLate ? 'text-rose-400 font-bold' : 'text-slate-200'}`}>
                                {p.due_date}
                              </span>
                              {!isPaid && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReschedulingPaymentId(p.id);
                                    setRescheduleDate(p.due_date);
                                  }}
                                  className="px-2 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 rounded-lg inline-flex items-center gap-1 text-[10px] font-bold"
                                  title="گۆڕینی بەروار"
                                >
                                  <Calendar className="w-3 h-3 shrink-0" />
                                  <span>گۆڕین</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                        <div className="font-bold text-indigo-400 whitespace-nowrap">
                          بڕ: <span className="font-mono ltr-num">${p.amount}</span>
                        </div>
                      </div>

                      {isPartial && (
                        <div className="text-[11px] text-amber-300">
                          دراوە: <span className="font-mono ltr-num">${paidSoFar}</span> • <span className="text-rose-400 font-bold">ماوەی مانگ: <span className="font-mono ltr-num">${remMonth}</span></span>
                        </div>
                      )}

                      {!isPaid && (
                        <button
                          type="button"
                          onClick={() => handleOpenPay(p)}
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs shadow-sm transition-colors"
                        >
                          {isPartial ? `تەواوکردنی قیست ($${remMonth})` : 'وەرگرتنی قیست'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* خشتەی مانگەکان بۆ دێسکتۆپ */}
              <table className="hidden md:table w-full text-right text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-2.5">مانگ</th>
                    <th className="p-2.5">وادەی دانەوە</th>
                    <th className="p-2.5">بڕی دیاریکراو</th>
                    <th className="p-2.5">دراو / ماوەی مانگ</th>
                    <th className="p-2.5">دۆخ</th>
                    <th className="p-2.5 text-center">کردار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {installmentPayments.map((p) => {
                    const isPaid = p.status === 'paid';
                    const isPartial = p.status === 'partially_paid';
                    const paidSoFar = Number(p.amount_paid) || 0;
                    const remMonth = Math.max(0, Math.round((p.amount - paidSoFar) * 100) / 100);
                    const isLate = !isPaid && p.due_date < todayStr;

                    return (
                      <tr key={p.id} className={isPaid ? 'bg-emerald-950/20' : isLate ? 'bg-rose-950/20' : ''}>
                        <td className="p-2.5 font-bold font-mono">مانگی {p.installment_number}</td>
                        <td className="p-2.5 font-mono">
                          {reschedulingPaymentId === p.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="date"
                                value={rescheduleDate}
                                onChange={(e) => setRescheduleDate(e.target.value)}
                                className="bg-slate-950 border border-indigo-500 rounded px-1.5 py-0.5 text-[11px] text-white"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveReschedule(p.id)}
                                className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-sans font-bold"
                              >
                                پاشەکەوت
                              </button>
                              <button
                                type="button"
                                onClick={() => setReschedulingPaymentId(null)}
                                className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded text-[10px]"
                              >
                                ✕
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className={`ltr-num ${isLate ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>
                                {p.due_date}
                              </span>
                              {!isPaid && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReschedulingPaymentId(p.id);
                                    setRescheduleDate(p.due_date);
                                  }}
                                  className="p-1 text-slate-500 hover:text-indigo-400 rounded"
                                  title="گۆڕینی بەرواری ئەم قیستە"
                                >
                                  <Calendar className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 font-bold font-mono text-indigo-400 ltr-num">${p.amount}</td>
                        <td className="p-2.5 font-mono">
                          {isPaid ? (
                            <span className="text-emerald-400 font-bold ltr-num">${paidSoFar}</span>
                          ) : isPartial ? (
                            <span className="text-amber-300 font-bold">
                              دراوە: ${paidSoFar} • <span className="text-rose-400">ماوە: ${remMonth}</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 ltr-num">$0 / ${p.amount}</span>
                          )}
                        </td>
                        <td className="p-2.5">
                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-bold text-[11px]">
                              <CheckCircle className="w-3.5 h-3.5" />
                              دراوە ({p.paid_date?.slice(0, 10)})
                            </span>
                          ) : isPartial ? (
                            <span className="inline-flex items-center gap-1 text-amber-300 font-bold text-[11px]">
                              <Clock className="w-3.5 h-3.5" />
                              بەشێکی دراوە
                            </span>
                          ) : isLate ? (
                            <span className="text-rose-400 font-bold text-[11px]">دواکەوتووە</span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">نەدراوە</span>
                          )}
                        </td>
                        <td className="p-2.5 text-center">
                          {!isPaid ? (
                            <button
                              type="button"
                              onClick={() => handleOpenPay(p)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] shadow-sm transition-colors"
                            >
                              {isPartial ? `تەواوکردن ($${remMonth})` : 'وەرگرتنی قیست'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-medium">تەواوە</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2 pt-3 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => onViewReceipt(selectedInstallment.sale_id)}
                className="px-4 py-2.5 sm:py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <FileText className="w-4 h-4" />
                <span>چاپکردنی گرێبەستی فەرمی</span>
              </button>

              <button
                type="button"
                onClick={() => setShowContractModal(false)}
                className="px-4 py-2.5 sm:py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl font-semibold"
              >
                داخستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مۆداڵی تۆمارکردنی پارەدانی مانگانە (تەواو یان بەشەکی یان زیاتر لە مانگێک) */}
      {showPayModal && payingPayment && selectedInstallment && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm max-h-[90dvh] overflow-y-auto p-5 shadow-2xl">
            <h3 className="text-sm font-black text-white mb-1">وەرگرتنی پارەی قیست (تەواو یان بەشەکی)</h3>
            <p className="text-xs text-slate-400 mb-3">
              مانگی ({payingPayment.installment_number}) • وادە: <span className="font-mono ltr-num">{payingPayment.due_date}</span>
              <span className="block mt-1 text-indigo-300">
                دەتوانیت بەشێکی پارەکە وەربگریت یان چەند مانگێک پێکەوە (تا <span className="font-mono ltr-num">${selectedInstallment.remaining_balance}</span>).
              </span>
            </p>

            <form onSubmit={handleExecutePayment} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">بڕی پارەی وەرگیراو ($ USD):</label>
                <input
                  type="number"
                  required
                  min={0.5}
                  step="0.5"
                  max={selectedInstallment.remaining_balance}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 font-mono text-base font-bold text-emerald-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">تێبینی (ئارەزوومەندانە):</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="درا بە کاش لەلایەن کڕیار..."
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
                  تۆمارکردنی پارەدان
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
