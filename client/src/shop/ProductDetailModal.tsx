import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingBag,
  MessageCircle,
  Check,
  Plus,
  Minus,
  ShieldCheck,
  BatteryCharging,
  Sparkles,
  PackageCheck,
  Layers,
} from 'lucide-react';
import { ShopInfo, ShopProduct, ShopTheme, ShopVariant } from './types';
import { ProductVisual } from './ProductVisual';
import {
  buildQuickProductWhatsAppMessage,
  buildWhatsAppUrl,
  formatIqd,
  formatUsd,
  formatVariantLabel,
  usdToIqd,
} from './whatsapp';

interface ProductDetailModalProps {
  product: ShopProduct | null;
  shop: ShopInfo;
  theme: ShopTheme;
  onClose: () => void;
  onAddToCart: (product: ShopProduct, variant: ShopVariant | null, quantity: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  shop,
  theme,
  onClose,
  onAddToCart,
}) => {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedVariantIdx(0);
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [product, onClose]);

  if (!product) return null;

  const isDark = theme === 'dark';
  const exchangeRate = Number(shop.exchange_rate) || 153000;
  const hasVariants = product.variants && product.variants.length > 0;
  const activeVariant: ShopVariant | null = hasVariants
    ? product.variants[selectedVariantIdx] || product.variants[0]
    : null;

  const maxStock = activeVariant ? activeVariant.available_count : product.stock_quantity;
  const isOutOfStock = maxStock <= 0;

  const unitPriceUsd = activeVariant ? activeVariant.sell_price_usd : product.sell_price_usd;
  const unitPriceIqd = usdToIqd(unitPriceUsd, exchangeRate);

  const handleQuickWhatsApp = () => {
    const msg = buildQuickProductWhatsAppMessage(product, shop, activeVariant, quantity);
    const url = buildWhatsAppUrl(shop, msg);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-3xl rounded-3xl border shadow-2xl overflow-y-auto md:overflow-hidden max-h-[92dvh] flex flex-col md:flex-row ${
          isDark
            ? 'bg-slate-900 border-slate-700/80 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* دوگمەی داخستن */}
        <button
          type="button"
          onClick={onClose}
          aria-label="داخستن"
          className={`absolute top-3.5 left-3.5 z-20 p-2.5 rounded-full backdrop-blur-md transition-colors ${
            isDark
              ? 'bg-slate-950/75 hover:bg-slate-800 text-slate-300 border border-slate-700/60'
              : 'bg-white/90 hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-sm'
          }`}
          title="داخستن"
        >
          <X className="w-4 h-4" />
        </button>

        {/* وێنە / پیشاندانی کاڵا */}
        <div className="md:w-[44%] shrink-0 relative">
          <ProductVisual
            product={product}
            theme={theme}
            size="modal"
            className="w-full h-56 sm:h-64 md:h-full md:min-h-[280px]"
          />

          {/* تاگی پۆلێن و دۆخ */}
          <div className="absolute top-3.5 right-3.5 left-14 flex flex-wrap gap-1.5">
            {product.category_name && (
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md border ${
                  isDark
                    ? 'bg-slate-950/75 border-white/10 text-slate-200'
                    : 'bg-white/90 border-slate-200 text-slate-700 shadow-xs'
                }`}
              >
                {product.category_name}
              </span>
            )}
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold backdrop-blur-md ${
                isOutOfStock
                  ? 'bg-rose-500/90 text-white'
                  : 'bg-emerald-500/90 text-white'
              }`}
            >
              {isOutOfStock ? 'نەماوە لە کۆگا' : `بەردەستە (${maxStock})`}
            </span>
          </div>
        </div>

        {/* وردەکاری و هەڵبژاردن */}
        <div className="flex-1 p-5 sm:p-6 md:overflow-y-auto flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              {product.brand && (
                <div className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase text-indigo-500 mb-1">
                  <Sparkles className="w-3 h-3" />
                  <span>{product.brand}</span>
                  {product.model && <span className="opacity-60">• {product.model}</span>}
                </div>
              )}
              <h2 className="text-xl sm:text-2xl font-black leading-snug">{product.name}</h2>
            </div>

            {/* نرخ بە دۆلار و دینار */}
            <div
              className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                isDark
                  ? 'bg-slate-950/70 border-slate-800'
                  : 'bg-slate-50 border-slate-200/80'
              }`}
            >
              <div>
                <div className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  نرخی کاڵا (بە دۆلار)
                </div>
                <div className="text-2xl sm:text-3xl font-black font-mono ltr-num text-emerald-500 mt-0.5">
                  {formatUsd(unitPriceUsd)}
                </div>
              </div>
              <div className="text-left">
                <div className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  نرخی خەمڵێنراو بە دینار
                </div>
                <div className={`text-base sm:text-lg font-extrabold font-mono ltr-num mt-0.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                  {formatIqd(unitPriceIqd)}
                </div>
              </div>
            </div>

            {/* بژاردە بەردەستەکانی مۆبایل (ڕەنگ، بیرگە، دۆخ) */}
            {hasVariants && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Layers className="w-3.5 h-3.5 text-indigo-500" />
                  <span>بژاردە بەردەستەکان هەڵبژێرە (ڕەنگ / بیرگە / دۆخ):</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {product.variants.map((v, idx) => {
                    const selected = idx === selectedVariantIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedVariantIdx(idx);
                          setQuantity(1);
                        }}
                        className={`p-2.5 rounded-xl border text-right transition-all flex items-center justify-between gap-2 ${
                          selected
                            ? isDark
                              ? 'bg-indigo-500/15 border-indigo-500 text-white shadow-md shadow-indigo-500/10'
                              : 'bg-indigo-50 border-indigo-500 text-indigo-950 shadow-xs'
                            : isDark
                            ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold leading-snug break-words">{formatVariantLabel(v)}</div>
                          <div className="flex items-center gap-2 mt-0.5 text-[10px] opacity-80">
                            <span className="font-mono ltr-num font-bold text-emerald-500">
                              {formatUsd(v.sell_price_usd)}
                            </span>
                            <span>• {v.available_count} دانە</span>
                            {v.battery_health && v.condition === 'used' && (
                              <span className="inline-flex items-center gap-0.5 text-amber-500">
                                <BatteryCharging className="w-3 h-3" />
                                {v.battery_health}%
                              </span>
                            )}
                          </div>
                        </div>
                        {selected && (
                          <div className="w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* تێبینی و تایبەتمەندی */}
            {product.notes && (
              <div
                className={`p-3.5 rounded-2xl text-xs leading-relaxed border ${
                  isDark
                    ? 'bg-slate-950/50 border-slate-800/80 text-slate-300'
                    : 'bg-slate-50 border-slate-200/70 text-slate-600'
                }`}
              >
                <div className="font-bold mb-1 opacity-80">تێبینی و زانیاری زیاتر:</div>
                <p>{product.notes}</p>
              </div>
            )}

            {/* نیشانەکانی متمانە */}
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                  isDark ? 'bg-slate-800/80 text-slate-300' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>کاڵای ئەسڵی و گەرەنتیکراو</span>
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold ${
                  isDark ? 'bg-slate-800/80 text-slate-300' : 'bg-slate-100 text-slate-600'
                }`}
              >
                <PackageCheck className="w-3.5 h-3.5 text-indigo-500" />
                <span>داواکردنی ڕاستەوخۆ بە واتسئەپ</span>
              </span>
            </div>
          </div>

          {/* ژمارە و دوگمەکانی داواکردن */}
          <div className="space-y-3 pt-3 border-t border-slate-500/15">
            {!isOutOfStock && (
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold opacity-80">ژمارەی داواکراو:</span>
                <div
                  className={`inline-flex items-center gap-2 rounded-xl p-1 border ${
                    isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    aria-label="کەمکردنەوەی ژمارە"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                      isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-white text-slate-700'
                    }`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-black font-mono ltr-num">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="زیادکردنی ژمارە"
                    onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                      isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-white text-slate-700'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  onAddToCart(product, activeVariant, quantity);
                  onClose();
                }}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOutOfStock ? 'لە کۆگادا نەماوە' : 'زیادکردن بۆ سەبەتە'}</span>
              </button>

              <button
                type="button"
                onClick={handleQuickWhatsApp}
                className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isOutOfStock ? 'پرسیارکردن لە واتسئەپ' : 'داواکردنی خێرا بە واتسئەپ'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
