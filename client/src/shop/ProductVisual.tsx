import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Tablet,
  Headphones,
  Cable,
  Plug,
  Shield,
  Package,
  Sparkles,
} from 'lucide-react';
import { ShopProduct, ShopTheme } from './types';

interface ProductVisualProps {
  product: ShopProduct;
  theme: ShopTheme;
  size?: 'card' | 'modal' | 'thumb';
  className?: string;
}

function getBrandStyle(brand?: string, type?: string) {
  const b = (brand || '').toLowerCase();
  if (b.includes('apple') || b.includes('iphone') || b.includes('ipad')) {
    return {
      darkBg: 'from-slate-800 via-zinc-900 to-slate-950',
      lightBg: 'from-slate-100 via-zinc-50 to-indigo-50/70',
      orb1: 'bg-indigo-500/25',
      orb2: 'bg-sky-400/20',
      accent: 'text-indigo-400',
      lightAccent: 'text-indigo-600',
      label: 'APPLE',
    };
  }
  if (b.includes('samsung') || b.includes('galaxy')) {
    return {
      darkBg: 'from-blue-950/90 via-slate-900 to-slate-950',
      lightBg: 'from-blue-50 via-sky-50/60 to-slate-100',
      orb1: 'bg-blue-500/25',
      orb2: 'bg-cyan-400/20',
      accent: 'text-sky-400',
      lightAccent: 'text-blue-600',
      label: 'SAMSUNG',
    };
  }
  if (b.includes('xiaomi') || b.includes('redmi') || b.includes('poco')) {
    return {
      darkBg: 'from-orange-950/70 via-slate-900 to-slate-950',
      lightBg: 'from-orange-50 via-amber-50/60 to-slate-100',
      orb1: 'bg-orange-500/25',
      orb2: 'bg-amber-400/20',
      accent: 'text-amber-400',
      lightAccent: 'text-orange-600',
      label: 'XIAOMI',
    };
  }
  if (b.includes('honor') || b.includes('huawei') || b.includes('oppo') || b.includes('realme')) {
    return {
      darkBg: 'from-emerald-950/70 via-slate-900 to-slate-950',
      lightBg: 'from-emerald-50 via-teal-50/60 to-slate-100',
      orb1: 'bg-emerald-500/25',
      orb2: 'bg-teal-400/20',
      accent: 'text-emerald-400',
      lightAccent: 'text-emerald-600',
      label: (brand || '').toUpperCase(),
    };
  }
  if (type === 'phone') {
    return {
      darkBg: 'from-indigo-950/80 via-slate-900 to-slate-950',
      lightBg: 'from-indigo-50 via-sky-50/60 to-slate-100',
      orb1: 'bg-indigo-500/25',
      orb2: 'bg-violet-400/20',
      accent: 'text-indigo-400',
      lightAccent: 'text-indigo-600',
      label: (brand || 'SMARTPHONE').toUpperCase(),
    };
  }
  return {
    darkBg: 'from-violet-950/70 via-slate-900 to-slate-950',
    lightBg: 'from-violet-50 via-fuchsia-50/50 to-slate-100',
    orb1: 'bg-violet-500/20',
    orb2: 'bg-sky-400/20',
    accent: 'text-violet-400',
    lightAccent: 'text-violet-600',
    label: (brand || 'ACCESSORY').toUpperCase(),
  };
}

function getCategoryIcon(product: ShopProduct) {
  const cat = `${product.category_name || ''} ${product.name || ''}`.toLowerCase();
  if (cat.includes('تابلێت') || cat.includes('ئایپاد') || cat.includes('ipad') || cat.includes('tab')) {
    return Tablet;
  }
  if (cat.includes('هێتفۆن') || cat.includes('ئێربۆد') || cat.includes('airpod') || cat.includes('buds') || cat.includes('headphone')) {
    return Headphones;
  }
  if (cat.includes('کێبڵ') || cat.includes('بارگاو') || cat.includes('cable') || cat.includes('charger')) {
    return Cable;
  }
  if (cat.includes('کەلە') || cat.includes('ئەداپتەر') || cat.includes('adapter')) {
    return Plug;
  }
  if (cat.includes('کەڤەر') || cat.includes('بەرگ') || cat.includes('ستیکەر') || cat.includes('شاشە') || cat.includes('cover') || cat.includes('case')) {
    return Shield;
  }
  if (product.type === 'phone') return Smartphone;
  return Package;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  product,
  theme,
  size = 'card',
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [product.image_url]);

  const style = getBrandStyle(product.brand, product.type);
  const Icon = getCategoryIcon(product);

  const hasValidImage = Boolean(product.image_url && !imgError);

  if (hasValidImage) {
    return (
      <div
        className={`relative overflow-hidden flex items-center justify-center p-2 ${
          theme === 'dark' ? 'bg-slate-900/90' : 'bg-slate-100/80'
        } ${className}`}
      >
        <img
          src={product.image_url!}
          alt={product.name}
          onError={() => setImgError(true)}
          loading="lazy"
          className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
        />
      </div>
    );
  }

  const isDark = theme === 'dark';
  const iconSize =
    size === 'thumb' ? 'w-5 h-5' : size === 'modal' ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-8 h-8 sm:w-11 sm:h-11';
  const boxSize =
    size === 'thumb' ? 'w-10 h-10 rounded-xl' : size === 'modal' ? 'w-28 h-28 sm:w-32 sm:h-32 rounded-3xl' : 'w-14 h-14 sm:w-20 sm:h-20 rounded-2xl';

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center bg-gradient-to-br ${
        isDark ? style.darkBg : style.lightBg
      } ${className}`}
    >
      {/* گڵۆی نەرمی پاشبنەما */}
      <div
        className={`absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl pointer-events-none ${style.orb1}`}
      />
      <div
        className={`absolute -bottom-8 -left-8 w-28 h-28 rounded-full blur-2xl pointer-events-none ${style.orb2}`}
      />

      {/* پاتێرنی وردی تۆڕ */}
      <div
        className={`absolute inset-0 pointer-events-none opacity-[0.06] ${
          isDark ? 'bg-[radial-gradient(#fff_1px,transparent_1px)]' : 'bg-[radial-gradient(#0f172a_1px,transparent_1px)]'
        } [background-size:14px_14px]`}
      />

      {/* ئایکۆنی ناوەندی بە ستایلی شوشەیی */}
      <div
        className={`relative z-10 ${boxSize} flex items-center justify-center border backdrop-blur-md shadow-xl transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3 ${
          isDark
            ? 'bg-white/[0.06] border-white/15 shadow-black/40'
            : 'bg-white/80 border-slate-200/90 shadow-slate-300/40'
        }`}
      >
        <Icon className={`${iconSize} ${isDark ? style.accent : style.lightAccent}`} strokeWidth={1.6} />
      </div>

      {size !== 'thumb' && (
        <div
          className={`relative z-10 mt-3 flex items-center gap-1 text-[10px] font-black uppercase ${
            isDark ? 'text-slate-400/80' : 'text-slate-500'
          }`}
        >
          <Sparkles className="w-2.5 h-2.5 opacity-70" />
          <span dir="ltr">{style.label}</span>
        </div>
      )}
    </div>
  );
};
