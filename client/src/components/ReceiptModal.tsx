import React, { useEffect } from 'react';
import { Printer, X, FileText } from 'lucide-react';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: any; // { sale, items, installment, installment_payments, settings }
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ isOpen, onClose, data }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !data || !data.sale) return null;

  const { sale, items = [], installment, installment_payments = [], debt, settings = {} } = data;
  const isInstallment = sale.sale_type === 'installment';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      onClick={onClose}
      className="print-modal-overlay fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="print-modal-card bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* هێڵی کۆنتڕۆڵ (لە کاتی چاپدا دەرناکەوێت) */}
        <div className="no-print p-3 sm:p-3.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-850 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Printer className="w-4 h-4 text-indigo-400 shrink-0" />
            <h3 className="font-bold text-xs text-white truncate">
              {isInstallment ? 'گرێبەست و پسوولەی قیست' : 'پسوولەی فەرمی فرۆشتن'}
            </h3>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>چاپکردن</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="داخستن"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* بەشی پسوولەکە (کاغەزی سپی تەواو بێ بڕانی بەشی خوارەوە) */}
        <div className="print-modal-body flex-1 overflow-y-auto p-3 sm:p-5 bg-slate-950">
          <div 
            id="printable-receipt" 
            className="w-full max-w-[480px] mx-auto bg-white text-slate-900 p-4 sm:p-6 rounded-xl shadow-md text-xs font-sans print:shadow-none print:w-full print:p-2"
            dir="rtl"
          >
            {/* لۆگۆ و ناوی دوکان */}
            <div className="text-center pb-3 border-b-2 border-slate-800">
              <h1 className="text-xl font-black text-slate-900">
                {settings.shop_name || 'دوکانی روئیا'}
              </h1>
              <p className="text-[11px] text-slate-600 font-medium">مۆبایل و هەموو جۆرە پێداویستی و ئێکسسواراتێک</p>
              <div className="text-[10px] text-slate-500 mt-1 flex flex-wrap justify-center gap-x-2">
                {settings.shop_phone_1?.trim() && (
                  <span className="font-mono ltr-num">{settings.shop_phone_1.trim()}</span>
                )}
                {settings.shop_phone_2?.trim() && (
                  <>
                    {settings.shop_phone_1?.trim() && <span>•</span>}
                    <span className="font-mono ltr-num">{settings.shop_phone_2.trim()}</span>
                  </>
                )}
                {(settings.shop_phone_1?.trim() || settings.shop_phone_2?.trim()) && <span>•</span>}
                <span>{settings.shop_address || 'کوردستان'}</span>
              </div>
            </div>

            {/* زانیاری پسوولە و کڕیار */}
            <div className="my-3 py-2 border-b border-dashed border-slate-300 space-y-1.5 text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div>
                  <span className="text-slate-500">پسوولە: </span>
                  <span className="font-bold font-mono ltr-num whitespace-nowrap">{sale.invoice_no}</span>
                </div>
                <div>
                  <span className="text-slate-500">بەروار: </span>
                  <span className="font-medium font-mono ltr-num whitespace-nowrap">{sale.created_at?.slice(0, 16)}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div>
                  <span className="text-slate-500">جۆری فرۆش: </span>
                  <span className="font-bold text-indigo-700">
                    {sale.sale_type === 'cash' ? 'کاش' : sale.sale_type === 'debt' ? 'قەرز' : 'قیست'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">کاشێر: </span>
                  <span className="font-medium">{sale.cashier_name || 'ئەدمین'}</span>
                </div>
              </div>

              {sale.customer_name && (
                <div className="pt-1.5 border-t border-slate-100 flex flex-wrap justify-between gap-2">
                  <div>
                    <span className="text-slate-500">کڕیار: </span>
                    <span className="font-bold">{sale.customer_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">مۆبایل: </span>
                    <span className="font-medium font-mono ltr-num">{sale.customer_phone}</span>
                  </div>
                </div>
              )}

              {isInstallment && sale.guarantor_name && (
                <div className="flex flex-wrap justify-between gap-2 bg-slate-50 p-1.5 rounded">
                  <div>
                    <span className="text-slate-500">کەفیل: </span>
                    <span className="font-bold">{sale.guarantor_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">مۆبایلی کەفیل: </span>
                    <span className="font-medium font-mono ltr-num">{sale.guarantor_phone}</span>
                  </div>
                </div>
              )}
            </div>

            {/* خشتەی کاڵاکان */}
            <table className="w-full text-right mb-3 text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600 font-bold">
                  <th className="py-1.5 pl-2">کاڵا</th>
                  <th className="py-1.5 px-1.5 text-center whitespace-nowrap">ژمارە</th>
                  <th className="py-1.5 px-1.5 text-left whitespace-nowrap">نرخ</th>
                  <th className="py-1.5 pr-1.5 text-left whitespace-nowrap">کۆ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((it: any, idx: number) => (
                  <tr key={idx}>
                    <td className="py-1.5 pl-2 align-top">
                      <div className="font-bold text-slate-800 leading-snug">{it.item_name}</div>
                      {it.imei && (
                        <div className="text-[9px] text-slate-500 font-mono ltr-num break-all">IMEI: {it.imei}</div>
                      )}
                    </td>
                    <td className="py-1.5 px-1.5 text-center font-bold align-top whitespace-nowrap">{it.quantity}</td>
                    <td className="py-1.5 px-1.5 text-left font-mono ltr-num align-top whitespace-nowrap">${it.unit_price}</td>
                    <td className="py-1.5 pr-1.5 text-left font-bold font-mono ltr-num align-top whitespace-nowrap">${it.total_price}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* حساباتی دارایی */}
            <div className="border-t-2 border-slate-800 pt-2 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-600">کۆی گشتی کاڵاکان:</span>
                <span className="font-bold font-mono ltr-num whitespace-nowrap shrink-0">${sale.subtotal}</span>
              </div>
              {sale.discount > 0 && (
                <div className="flex items-center justify-between gap-2 text-rose-600">
                  <span>داشکاندن:</span>
                  <span className="font-bold font-mono ltr-num whitespace-nowrap shrink-0">-${sale.discount}</span>
                </div>
              )}
              <div className="flex items-start justify-between gap-2 text-sm font-black pt-1 border-t border-slate-200">
                <span>بڕی کۆتایی:</span>
                <div className="text-left shrink-0">
                  <span className="font-mono ltr-num whitespace-nowrap">${sale.final_total}</span>
                  {sale.exchange_rate > 0 && (
                    <span className="block text-[9px] font-medium text-slate-500 font-mono ltr-num whitespace-nowrap">
                      ({Math.round(sale.final_total * (sale.exchange_rate / 100)).toLocaleString()} د.ع)
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-emerald-700 font-bold">
                <span>
                  {isInstallment
                    ? sale.paid_amount > 0
                      ? 'پێشەکی دراو:'
                      : 'پێشەکی:'
                    : 'بڕی دراو (کاش):'}
                </span>
                <span className="font-mono ltr-num whitespace-nowrap shrink-0">
                  {isInstallment && sale.paid_amount <= 0 ? 'بێ پێشەکی ($0)' : `$${sale.paid_amount}`}
                </span>
              </div>
              {sale.remaining_amount > 0 && (
                <div className="flex items-center justify-between gap-2 text-rose-700 font-bold">
                  <span>بڕی ماوە ({sale.sale_type === 'installment' ? 'قیست' : 'قەرز'}):</span>
                  <span className="font-mono ltr-num whitespace-nowrap shrink-0">${sale.remaining_amount}</span>
                </div>
              )}
              {debt?.due_date && (
                <div className="flex items-center justify-between gap-2 text-indigo-800 font-bold pt-1 border-t border-slate-200">
                  <span>بەرواری دانەوەی قەرز:</span>
                  <span className="font-mono ltr-num whitespace-nowrap shrink-0">{debt.due_date}</span>
                </div>
              )}
            </div>

            {/* ئەگەر فرۆشتنی قیست بێت: خشتەی مانگەکان و گرێبەست */}
            {isInstallment && installment && (
              <div className="mt-4 pt-3 border-t-2 border-indigo-200 bg-indigo-50/50 p-2.5 rounded-lg text-[10px]">
                <div className="font-bold text-indigo-900 mb-1.5 flex items-center gap-1 justify-start">
                  <FileText className="w-3 h-3 shrink-0" />
                  <span>ڕێکخستنی قیستەکان:</span>
                </div>
                <div className="flex items-center justify-between gap-2 mb-2 text-indigo-950">
                  <div>ماوە: <b>{installment.months_count} مانگ</b></div>
                  <div className="text-left">قیستی مانگانە: <b className="font-mono ltr-num">${installment.monthly_payment}</b></div>
                </div>

                {installment_payments.length > 0 && (
                  <div className="border border-indigo-200 rounded overflow-hidden mb-2 bg-white">
                    <table className="w-full text-center text-[9px]">
                      <thead className="bg-indigo-100 text-indigo-900 font-bold">
                        <tr>
                          <th className="p-1.5">مانگ</th>
                          <th className="p-1.5">بەروار</th>
                          <th className="p-1.5">بڕ</th>
                          <th className="p-1.5">دۆخ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-indigo-100">
                        {installment_payments.map((p: any) => (
                          <tr key={p.id} className={p.status === 'paid' ? 'bg-emerald-50' : ''}>
                            <td className="p-1.5 font-bold">{p.installment_number}</td>
                            <td className="p-1.5 font-mono ltr-num whitespace-nowrap">{p.due_date}</td>
                            <td className="p-1.5 font-bold font-mono ltr-num whitespace-nowrap">${p.amount}</td>
                            <td className="p-1.5 whitespace-nowrap">
                              {p.status === 'paid' ? (
                                <span className="text-emerald-700 font-bold">دراوە</span>
                              ) : p.status === 'partially_paid' ? (
                                <span className="text-amber-700 font-bold">بەشێکی (<span className="ltr-num font-mono">${p.amount_paid}</span>)</span>
                              ) : (
                                <span className="text-slate-500">ماوە</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <p className="text-[9px] text-slate-600 leading-tight">
                  {settings.installment_terms || 'کڕیار پابەندە لە کاتی خۆیدا قیستی مانگانە بدات. لە کاتی دواکەوتن بەڕێوەبەرایەتی مافی یاسایی هەیە.'}
                </p>

                {/* واژۆکان بۆ گرێبەستی قیست */}
                <div className="mt-5 pt-3 border-t border-indigo-200 grid grid-cols-3 gap-3 text-center text-[10px]">
                  <div>
                    <span className="block text-slate-500 mb-6">واژۆی کڕیار:</span>
                    <span className="block border-t border-dashed border-slate-400" />
                  </div>
                  <div>
                    <span className="block text-slate-500 mb-6">واژۆی کەفیل:</span>
                    <span className="block border-t border-dashed border-slate-400" />
                  </div>
                  <div>
                    <span className="block text-slate-500 mb-6">واژۆ و مۆری دوکان:</span>
                    <span className="block border-t border-dashed border-slate-400" />
                  </div>
                </div>
              </div>
            )}

            {/* تێبینی کۆتایی پسوولە */}
            <div className="mt-4 pt-2 text-center border-t border-slate-200 text-[10px] text-slate-500">
              <p>{settings.receipt_footer_note || 'سوپاس بۆ سەردانەکەتان بۆ دوکانی روئیا.'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
