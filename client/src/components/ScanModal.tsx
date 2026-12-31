import React, { useState, useEffect, useRef } from 'react';
import { api } from '../api/client';
import { Barcode, Search, Smartphone, Package, Check, X, AlertCircle } from 'lucide-react';

interface ScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddToCart?: (item: any, itemType: 'phone' | 'accessory') => void;
}

export const ScanModal: React.FC<ScanModalProps> = ({ isOpen, onClose, onAddToCart }) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCode('');
      setResult(null);
      setError(null);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = code.trim();
    if (!clean) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await api.scanCode(clean);
      if (res.success) {
        setResult(res);
      } else {
        setError(res.message || 'کاڵاکە نەدۆزرایەوە.');
      }
    } catch (err: any) {
      setError(err.message || 'هیچ کاڵایەک یان ئامێرێکی بەردەست بەم کۆدە نەدۆزرایەوە.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto shadow-2xl"
      >
        {/* سەرەوەی مۆداڵ */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
          <div className="flex items-center gap-2">
            <Barcode className="w-5 h-5 text-sky-400 shrink-0" />
            <h3 className="font-bold text-sm text-white">پشکنینی بارکۆد یان کۆدی IMEI</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* فۆرمی سکان */}
        <div className="p-4">
          <form onSubmit={handleSearch} className="mb-4">
            <label className="block text-xs font-medium text-slate-300 mb-2">
              کۆدی بارکۆد یان ژمارەی IMEI بنووسە یان بە ئامێری سکانەر لێی بدە:
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="35899... / Barcode"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pr-4 pl-20 py-2.5 text-sm text-white text-left placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
              />
              <button
                type="submit"
                disabled={loading || !code.trim()}
                className="absolute left-1.5 top-1.5 bottom-1.5 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors flex items-center justify-center"
              >
                {loading ? 'گەڕان...' : <Search className="w-4 h-4" />}
              </button>
            </div>
          </form>

          {/* هەڵە */}
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center text-xs text-rose-300 gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* ئەنجامی دۆزراوە */}
          {result && (
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5 animate-in zoom-in-95 duration-100">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                    {result.item_type === 'phone' ? (
                      <Smartphone className="w-5 h-5" />
                    ) : (
                      <Package className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      {result.item_type === 'phone' ? result.item.product_name : result.item.name}
                    </h4>
                    <span className="text-[11px] text-slate-400">
                      {result.item.brand} {result.item.model || ''}
                    </span>
                  </div>
                </div>

                <div className="text-left">
                  <div className="text-base font-black text-emerald-400 font-mono ltr-num">
                    ${result.item.sell_price_usd}
                  </div>
                  {result.item_type === 'phone' ? (
                    <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      result.item.condition === 'new' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {result.item.condition === 'new' ? 'نوێ (New)' : 'بەکارهاتوو (Used)'}
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      مەخزەن: {result.item.stock_quantity} دانە
                    </span>
                  )}
                </div>
              </div>

              {/* وردەکاری زیاتری مۆبایل */}
              {result.item_type === 'phone' && (
                <div className="mt-3 pt-3 border-t border-slate-700/60 grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-900/60 p-2 rounded-lg">
                    <span className="text-slate-400 text-[10px] block">IMEI 1:</span>
                    <span className="font-mono text-slate-200 ltr-num break-all">{result.item.imei_1}</span>
                  </div>
                  <div className="bg-slate-900/60 p-2 rounded-lg">
                    <span className="text-slate-400 text-[10px] block">بیرگە / ڕەنگ:</span>
                    <span className="text-slate-200">{result.item.storage || '—'} / {result.item.color || '—'}</span>
                  </div>
                </div>
              )}

              {onAddToCart && (
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(result.item, result.item_type);
                    onClose();
                  }}
                  className="mt-4 w-full py-2.5 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>زیادکردن بۆ سەبەتەی فرۆشتن (POS)</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
