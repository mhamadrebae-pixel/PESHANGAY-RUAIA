import React, { useState, useRef } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Link2,
  Sparkles,
  Search,
  Trash2,
  Check,
  AlertCircle,
  FolderGit2,
} from 'lucide-react';
import {
  OFFICIAL_IMAGE_PRESETS,
  compressImageFileToDataUrl,
  findMatchingOfficialImage,
  formatKb,
} from '../utils/productImages';

interface ProductImagePickerProps {
  value: string;
  onChange: (nextUrl: string) => void;
  productName?: string;
  productBrand?: string;
}

export const ProductImagePicker: React.FC<ProductImagePickerProps> = ({
  value,
  onChange,
  productName = '',
  productBrand = '',
}) => {
  const [tab, setTab] = useState<'official' | 'upload' | 'url'>('official');
  const [presetSearch, setPresetSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [compressInfo, setCompressInfo] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const suggestedPreset = findMatchingOfficialImage(productName, productBrand);

  const filteredPresets = OFFICIAL_IMAGE_PRESETS.filter((p) => {
    if (brandFilter !== 'ALL' && p.brand !== brandFilter) return false;
    const q = presetSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.label.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setCompressInfo(null);
    setCompressing(true);

    try {
      const result = await compressImageFileToDataUrl(file, {
        maxDim: 480,
        maxBytes: 45 * 1024,
      });
      onChange(result.dataUrl);
      setCompressInfo(
        `قەبارە کەمکرایەوە: ${formatKb(result.originalBytes)} ← ${formatKb(result.compressedBytes)} (${result.width}×${result.height})`
      );
    } catch (err: any) {
      setUploadError(err.message || 'هەڵە لە کەمکردنەوەی قەبارەی وێنە.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const isDataUrl = value.startsWith('data:image/');

  return (
    <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3.5 space-y-3">
      {/* سەرپەڕی بەشی وێنە */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-extrabold text-slate-200">
            وێنەی کاڵا (بۆ فرۆشگای ئۆنڵاین /shop)
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {suggestedPreset && value !== suggestedPreset.url && (
            <button
              type="button"
              onClick={() => {
                onChange(suggestedPreset.url);
                setCompressInfo(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold flex items-center gap-1 transition-colors"
            >
              <Sparkles className="w-3 h-3" />
              <span>پێشنیاری خۆکار: {suggestedPreset.label}</span>
            </button>
          )}
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setCompressInfo(null);
              }}
              className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[10px] font-bold flex items-center gap-1 transition-colors"
              title="لابردنی وێنە"
            >
              <Trash2 className="w-3 h-3" />
              <span>لابردن</span>
            </button>
          )}
        </div>
      </div>

      {/* پێشبینینی وێنەی هەڵبژێردراو */}
      {value && (
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-900 border border-slate-800">
          <div className="w-16 h-16 rounded-xl bg-white p-1 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={value}
              alt="پێشبینین"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isDataUrl
                  ? 'وێنەی پەستێنراو بارکراوە'
                  : value.startsWith('/images/')
                  ? 'وێنەی GitHub / لۆکاڵ (0 KB ستۆرج)'
                  : 'وێنەی فەرمی بە لینک (0 KB ستۆرج)'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono truncate" dir="ltr">
              {isDataUrl ? `data:image (${formatKb(Math.round((value.length * 3) / 4))})` : value}
            </div>
          </div>
        </div>
      )}

      {/* تابەکان: وێنەی فەرمی / بارکردنی کەم-قەبارە / لینک و GitHub */}
      <div className="grid grid-cols-3 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
        <button
          type="button"
          onClick={() => setTab('official')}
          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
            tab === 'official'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>وێنەی فەرمی (لینک)</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('upload')}
          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
            tab === 'upload'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>بارکردن + بچووککردن</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('url')}
          className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
            tab === 'url'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>لینک / GitHub</span>
        </button>
      </div>

      {/* ناوەڕۆکی تابی ١: کتێبخانەی وێنە فەرمییەکان */}
      {tab === 'official' && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[140px]">
              <input
                type="text"
                value={presetSearch}
                onChange={(e) => setPresetSearch(e.target.value)}
                placeholder="گەڕان: iPhone 16, S25, Redmi, AirPods..."
                className="w-full bg-slate-900 border border-slate-700/80 rounded-xl py-1.5 pr-3 pl-8 text-[11px] text-white focus:outline-none focus:border-indigo-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
            </div>

            <div className="flex items-center gap-1">
              {['ALL', 'Apple', 'Samsung', 'Xiaomi', 'Honor'].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrandFilter(b)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors ${
                    brandFilter === b
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {b === 'ALL' ? 'هەموو' : b}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
            {filteredPresets.map((preset) => {
              const selected = value === preset.url;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onChange(preset.url);
                    setCompressInfo(null);
                  }}
                  className={`p-1.5 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                    selected
                      ? 'bg-indigo-500/20 border-indigo-500 ring-1 ring-indigo-500'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="w-full h-14 rounded-lg bg-white p-1 flex items-center justify-center overflow-hidden">
                    <img
                      src={preset.url}
                      alt={preset.label}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-200 truncate w-full">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-slate-400">
            وێنە فەرمییەکان ڕاستەوخۆ بە لینک لە سێرڤەری فەرمی دەخوێنرێنەوە و هیچ قەبارەیەک لە ستۆرجی کڵاودەکەت ناگرن.
          </p>
        </div>
      )}

      {/* ناوەڕۆکی تابی ٢: بارکردنی ڕاستەوخۆ لەگەڵ کەمکردنەوەی قەبارە */}
      {tab === 'upload' && (
        <div className="space-y-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelected}
            className="hidden"
          />
          <button
            type="button"
            disabled={compressing}
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-5 px-4 rounded-xl border-2 border-dashed border-slate-700 hover:border-indigo-500 bg-slate-900/70 hover:bg-slate-900 transition-colors flex flex-col items-center justify-center gap-1.5 text-center"
          >
            <Upload className="w-6 h-6 text-indigo-400" />
            <span className="text-xs font-bold text-slate-200">
              {compressing
                ? 'خەریکی کەمکردنەوەی قەبارەی وێنەکەم...'
                : 'کلیک بکە بۆ هەڵبژاردنی وێنە لە مۆبایل یان کۆمپیوتەر'}
            </span>
            <span className="text-[10px] text-slate-400">
              خۆکارانە قەبارەی وێنەکە بچووک و پەستێنراو دەکرێتەوە (کەمتر لە 45 KB) بۆ پاراستنی ستۆرج
            </span>
          </button>

          {compressInfo && (
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{compressInfo}</span>
            </div>
          )}

          {uploadError && (
            <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-semibold flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>
      )}

      {/* ناوەڕۆکی تابی ٣: لینکی دەرەکی یان GitHub */}
      {tab === 'url' && (
        <div className="space-y-2">
          <input
            type="text"
            dir="ltr"
            value={isDataUrl ? '' : value}
            onChange={(e) => {
              setCompressInfo(null);
              onChange(e.target.value);
            }}
            placeholder="https://... یان /images/products/iphone16.webp"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs text-white font-mono text-left focus:outline-none focus:border-indigo-500"
          />
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-[10px] text-indigo-200 leading-relaxed">
            <FolderGit2 className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <div>
              <b>بۆ بارکردنی وێنە لەسەر GitHub (بێ بەکارهێنانی ستۆرجی داتابەیس):</b> وێنەکانت بخە ناو فۆڵدەری{' '}
              <code className="px-1 py-0.5 rounded bg-slate-950 text-sky-300" dir="ltr">
                client/public/images/products/
              </code>{' '}
              و لێرە تەنها بنووسە{' '}
              <code className="px-1 py-0.5 rounded bg-slate-950 text-emerald-300" dir="ltr">
                /images/products/name.webp
              </code>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
