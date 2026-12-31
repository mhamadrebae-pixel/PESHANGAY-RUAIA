import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  MessageCircle,
  Copy,
  Check,
  MapPin,
  Navigation,
  ExternalLink,
  User,
  Phone,
  FileText,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import { CustomerCheckoutInfo, ShopCartItem, ShopInfo, ShopTheme } from './types';
import {
  buildCartWhatsAppMessage,
  buildWhatsAppUrl,
  formatIqd,
  formatUsd,
  usdToIqd,
} from './whatsapp';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: ShopCartItem[];
  shop: ShopInfo;
  theme: ShopTheme;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const KURDISTAN_CITIES = [
  'هەولێر',
  'سلێمانی',
  'دهۆک',
  'هەڵەبجە',
  'کەرکوک',
  'زاخۆ',
  'سۆران',
  'ڕاپەڕین / ڕانیە',
  'گەرمیان / کەلار',
  'چەمچەماڵ',
  'کۆیە',
  'شارێکی تر',
];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  shop,
  theme,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}) => {
  const [customer, setCustomer] = useState<CustomerCheckoutInfo>(() => {
    try {
      const saved = localStorage.getItem('ruya_shop_customer');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      fullName: '',
      phone: '',
      city: 'هەولێر',
      address: '',
      paymentMethod: 'cash_on_delivery',
      notes: '',
    };
  });

  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';
  const exchangeRate = Number(shop.exchange_rate) || 153000;
  const totalUsd = items.reduce((sum, i) => sum + i.unit_price_usd * i.quantity, 0);
  const totalIqd = usdToIqd(totalUsd, exchangeRate);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const persistCustomer = (next: CustomerCheckoutInfo) => {
    setCustomer(next);
    try {
      localStorage.setItem('ruya_shop_customer', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const validateAndBuildMessage = (): string | null => {
    if (items.length === 0) {
      setError('سەبەتەکەت بەتاڵە.');
      return null;
    }
    if (!customer.fullName.trim()) {
      setError('تکایە ناوی تەواوی خۆت بنووسە.');
      return null;
    }
    if (!customer.phone.trim() || customer.phone.replace(/[^\d]/g, '').length < 9) {
      setError('تکایە ژمارەی مۆبایلێکی دروست بنووسە (بۆ نموونە: 07501234567).');
      return null;
    }
    setError(null);
    return buildCartWhatsAppMessage(items, customer, shop);
  };

  const handleSendWhatsApp = (e: React.FormEvent) => {
    e.preventDefault();
    const message = validateAndBuildMessage();
    if (!message) return;

    const url = buildWhatsAppUrl(shop, message);
    window.open(url, '_blank', 'noopener,noreferrer');
    setSentSuccess(true);
    setTimeout(() => setSentSuccess(false), 5000);
  };

  const handleCopyOrder = async () => {
    const message = validateAndBuildMessage();
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('نەتوانرا دەقەکە کۆپی بکرێت، تکایە دوگمەی واتسئەپ بەکاربهێنە.');
    }
  };

  const inputClass = `w-full rounded-xl px-3 py-2.5 text-xs border transition-colors focus:outline-none ${
    isDark
      ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-emerald-500'
      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white'
  }`;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
      {/* ناوچەی داخستن */}
      <div className="flex-1" onClick={onClose} />

      {/* پەنێڵی سەبەتە */}
      <div
        className={`w-full max-w-md h-full flex flex-col sm:border-r shadow-2xl ${
          isDark
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* سەرەوەی سەبەتە */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
            isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-600/20">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black">سەبەتەی کڕین و داواکاری</h3>
              <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {totalCount > 0 ? `${totalCount} کاڵا لە سەبەتەدایە` : 'هێشتا هیچ کاڵایەک هەڵنەبژێردراوە'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-rose-500 hover:bg-rose-500/10 transition-colors"
                title="بەتاڵکردنەوەی سەبەتە"
              >
                بەتاڵکردنەوە
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`p-2 rounded-xl transition-colors ${
                isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200/70 text-slate-500'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ناوەڕۆکی سەبەتە و فۆرم */}
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div
              className={`w-20 h-20 rounded-3xl flex items-center justify-center mb-4 border ${
                isDark
                  ? 'bg-slate-950 border-slate-800 text-slate-600'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <ShoppingBag className="w-9 h-9" strokeWidth={1.5} />
            </div>
            <h4 className="text-base font-black mb-1">سەبەتەی کڕینەکەت بەتاڵە</h4>
            <p className={`text-xs max-w-xs leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              کاڵا دڵخوازەکانت لە فرۆشگاکە هەڵبژێرە و دواتر بە یەک کلیک داواکارییەکەت بە واتسئەپ بنێرە.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
            >
              گەڕانەوە بۆ فرۆشگا
            </button>
          </div>
        ) : (
          <form onSubmit={handleSendWhatsApp} className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* لیستی کاڵاکان */}
              <div className="space-y-2.5">
                {items.map((item) => {
                  const lineUsd = item.unit_price_usd * item.quantity;
                  const lineIqd = usdToIqd(lineUsd, exchangeRate);
                  return (
                    <div
                      key={item.key}
                      className={`p-3 rounded-2xl border flex items-start justify-between gap-3 ${
                        isDark
                          ? 'bg-slate-950/70 border-slate-800'
                          : 'bg-slate-50/90 border-slate-200/80'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold truncate">{item.name}</div>
                        {item.variant_label && (
                          <div className="text-[10px] text-indigo-500 font-semibold mt-0.5">
                            {item.variant_label}
                          </div>
                        )}
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-xs font-black font-mono ltr-num text-emerald-500">
                            {formatUsd(lineUsd)}
                          </span>
                          <span className={`text-[10px] font-mono ltr-num ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            ({formatIqd(lineIqd)})
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          className="p-2 text-slate-400 hover:text-rose-500 rounded-lg transition-colors"
                          title="لابردن"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <div
                          className={`inline-flex items-center gap-1 rounded-xl p-0.5 border ${
                            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-indigo-500/15"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-black font-mono ltr-num">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.max_stock}
                            onClick={() => onUpdateQty(item.key, 1)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-indigo-500/15 disabled:opacity-30"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* فۆرمی زانیاری کڕیار بۆ ناردنی واتسئەپ */}
              <div
                className={`p-4 rounded-2xl border space-y-3 ${
                  isDark
                    ? 'bg-slate-950/50 border-slate-800'
                    : 'bg-white border-slate-200 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-black">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                  <span>زانیاری کڕیار بۆ ناردنی داواکاری</span>
                </div>

                {error && (
                  <div
                    className={`p-2.5 rounded-xl border text-[11px] font-semibold ${
                      isDark
                        ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {error}
                  </div>
                )}

                {sentSuccess && (
                  <div
                    className={`p-2.5 rounded-xl border text-[11px] font-semibold ${
                      isDark
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    }`}
                  >
                    واتسئەپ کرایەوە! تکایە لەناو واتسئەپ دوگمەی ناردن (Send) داگرە.
                  </div>
                )}

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold mb-1 opacity-80">
                    <User className="w-3 h-3" />
                    <span>ناوی تەواو *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={customer.fullName}
                    onChange={(e) => persistCustomer({ ...customer, fullName: e.target.value })}
                    placeholder="بۆ نموونە: ئارام محەمەد"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-semibold mb-1 opacity-80">
                      <Phone className="w-3 h-3" />
                      <span>ژمارەی مۆبایل *</span>
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={customer.phone}
                      onChange={(e) => persistCustomer({ ...customer, phone: e.target.value })}
                      placeholder="0750 000 0000"
                      className={`${inputClass} font-mono text-left`}
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1 text-[11px] font-semibold mb-1 opacity-80">
                      <MapPin className="w-3 h-3" />
                      <span>شار</span>
                    </label>
                    <select
                      value={customer.city}
                      onChange={(e) => persistCustomer({ ...customer, city: e.target.value })}
                      className={inputClass}
                    >
                      {KURDISTAN_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold mb-1 opacity-80">
                    <MapPin className="w-3 h-3" />
                    <span>ناونیشانی ورد (گەڕەک / شەقام)</span>
                  </label>
                  <input
                    type="text"
                    value={customer.address}
                    onChange={(e) => persistCustomer({ ...customer, address: e.target.value })}
                    placeholder="بۆ نموونە: گەڕەکی بەختیاری، نزیک..."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold mb-1 opacity-80">
                    <CreditCard className="w-3 h-3" />
                    <span>شێوازی کڕین و وەرگرتن</span>
                  </label>
                  <select
                    value={customer.paymentMethod}
                    onChange={(e) =>
                      persistCustomer({
                        ...customer,
                        paymentMethod: e.target.value as CustomerCheckoutInfo['paymentMethod'],
                      })
                    }
                    className={inputClass}
                  >
                    <option value="cash_on_delivery">کاش لە کاتی وەرگرتن (گەیاندن)</option>
                    <option value="pickup">وەرگرتن ڕاستەوخۆ لە دوکان</option>
                    <option value="installment_inquiry">داواکاری / پرسیار دەربارەی قیست</option>
                  </select>
                </div>

                {customer.paymentMethod === 'pickup' && (
                  <a
                    href={shop.shop_location_url || 'https://maps.app.goo.gl/1MstcfB8gqHTc9xS7'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-[11px] font-bold transition-colors ${
                      isDark
                        ? 'bg-sky-500/10 border-sky-500/30 text-sky-300 hover:bg-sky-500/20'
                        : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 shrink-0" />
                      <span>بینینی لۆکەیشنی دوکان لە Google Maps</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                )}

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold mb-1 opacity-80">
                    <FileText className="w-3 h-3" />
                    <span>تێبینی (بژاردەیی)</span>
                  </label>
                  <textarea
                    rows={2}
                    value={customer.notes}
                    onChange={(e) => persistCustomer({ ...customer, notes: e.target.value })}
                    placeholder="هەر تێبینییەکت هەیە دەربارەی ڕەنگ، کاتی گەیاندن..."
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* خوارەوەی سەبەتە: کۆی گشتی و دوگمەی واتسئەپ */}
            <div
              className={`p-4 border-t space-y-3 shrink-0 ${
                isDark ? 'border-slate-800 bg-slate-950/90' : 'border-slate-200 bg-slate-50/95'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  کۆی گشتی داواکاری:
                </span>
                <div className="text-left">
                  <div className="text-xl font-black font-mono ltr-num text-emerald-500">
                    {formatUsd(totalUsd)}
                  </div>
                  <div className={`text-[11px] font-bold font-mono ltr-num ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {formatIqd(totalIqd)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>ناردنی داواکاری بە واتسئەپ</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyOrder}
                  title="کۆپیکردنی دەقی داواکاری"
                  className={`p-3 rounded-xl border transition-colors ${
                    isDark
                      ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-300'
                      : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
