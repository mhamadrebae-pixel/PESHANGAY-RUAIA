import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Smartphone,
  Search,
  ShoppingBag,
  Sun,
  Moon,
  SlidersHorizontal,
  X,
  Sparkles,
  ShieldCheck,
  Truck,
  MessageCircle,
  Phone,
  MapPin,
  Navigation,
  ExternalLink,
  Plus,
  Eye,
  Check,
  RefreshCw,
  ArrowUpDown,
  DollarSign,
  Package,
  Tablet,
  Headphones,
  Cable,
  Shield,
  Plug,
  Lock,
} from 'lucide-react';
import {
  CurrencyMode,
  ShopCartItem,
  ShopCategory,
  ShopInfo,
  ShopProduct,
  ShopTheme,
  ShopVariant,
  SortOption,
} from './types';
import { ProductVisual } from './ProductVisual';
import { ProductDetailModal } from './ProductDetailModal';
import { CartDrawer } from './CartDrawer';
import {
  buildWhatsAppUrl,
  formatIqd,
  formatUsd,
  formatVariantLabel,
  usdToIqd,
} from './whatsapp';

const DEFAULT_MAP_URL = 'https://maps.app.goo.gl/1MstcfB8gqHTc9xS7';
const DEFAULT_MAP_EMBED_URL = 'https://maps.google.com/maps?q=35.1765853,45.98759&z=17&output=embed';

const DEFAULT_SHOP: ShopInfo = {
  shop_name: 'روئیا - مۆبایل و پێداویستی',
  shop_phone_1: '0750 000 0000',
  shop_phone_2: '',
  shop_whatsapp: '',
  shop_address: 'کوردستان، ناوبازاڕ',
  shop_location_url: DEFAULT_MAP_URL,
  exchange_rate: '153000',
  shop_tagline: 'باشترین مۆبایل و ئێکسسواراتی ئەسڵی بە گەرەنتی و نرخی گونجاو',
};

function renderCategoryIcon(icon?: string) {
  switch (icon) {
    case 'smartphone':
      return Smartphone;
    case 'tablet':
      return Tablet;
    case 'headphones':
      return Headphones;
    case 'cable':
      return Cable;
    case 'plug':
      return Plug;
    case 'shield':
      return Shield;
    default:
      return Package;
  }
}

export const ShopView: React.FC = () => {
  // دۆخی تاریک و ڕووناک (پاشەکەوتکراو لە LocalStorage)
  const [theme, setTheme] = useState<ShopTheme>(() => {
    try {
      const saved = localStorage.getItem('ruya_shop_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const [currencyMode, setCurrencyMode] = useState<CurrencyMode>('both_usd');

  // داتای فرۆشگا
  const [shop, setShop] = useState<ShopInfo>(DEFAULT_SHOP);
  const [categories, setCategories] = useState<ShopCategory[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [products, setProducts] = useState<ShopProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // گەڕان و فلتەرەکان
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedType, setSelectedType] = useState<'all' | 'phone' | 'accessory'>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  // سەبەتەی کڕین (Cart)
  const [cart, setCart] = useState<ShopCartItem[]>(() => {
    try {
      const saved = localStorage.getItem('ruya_shop_cart');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  // مۆداڵی وردەکاری کاڵا + تۆست
  const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const isDark = theme === 'dark';
  const exchangeRate = Number(shop.exchange_rate) || 153000;
  const shopLocationUrl = shop.shop_location_url || DEFAULT_MAP_URL;

  useEffect(() => {
    try {
      localStorage.setItem('ruya_shop_theme', theme);
    } catch {
      // ignore
    }
    const html = document.documentElement;
    const body = document.body;
    if (theme === 'dark') {
      html.classList.add('dark');
      html.style.colorScheme = 'dark';
      body.style.backgroundColor = '#070b14';
      body.style.color = '#f1f5f9';
    } else {
      html.classList.remove('dark');
      html.style.colorScheme = 'light';
      body.style.backgroundColor = '#f8fafc';
      body.style.color = '#0f172a';
    }
    return () => {
      html.classList.add('dark');
      html.style.colorScheme = 'dark';
      body.style.backgroundColor = '';
      body.style.color = '';
    };
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('ruya_shop_cart', JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  // گۆڕینی ناونیشانی پەڕە بۆ ناوی فرۆشگاکە
  useEffect(() => {
    document.title = `${shop.shop_name} | فرۆشگای ئۆنڵاین`;
  }, [shop.shop_name]);

  const loadCatalog = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/shop/catalog');
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'نەتوانرا کاڵاکان بار بکرێن.');
      }
      if (data.shop) setShop({ ...DEFAULT_SHOP, ...data.shop });
      setCategories(data.categories || []);
      setBrands(data.brands || []);
      setProducts(data.products || []);
    } catch (err: any) {
      setError(err.message || 'هەڵە لە پەیوەندی بە سێرڤەرەوە.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // زیادکردن بۆ سەبەتە
  const handleAddToCart = (product: ShopProduct, variant: ShopVariant | null, quantity = 1) => {
    const unitPriceUsd = variant ? variant.sell_price_usd : product.sell_price_usd;
    const maxStock = variant ? variant.available_count : product.stock_quantity;
    if (maxStock <= 0) return;

    const variantLabel = variant ? formatVariantLabel(variant) : undefined;
    const key = variant ? `${product.id}__${variantLabel}__${unitPriceUsd}` : `${product.id}`;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? { ...i, quantity: Math.min(i.max_stock, i.quantity + quantity) }
            : i
        );
      }
      return [
        ...prev,
        {
          key,
          product_id: product.id,
          name: product.name,
          brand: product.brand,
          type: product.type,
          image_url: product.image_url,
          unit_price_usd: unitPriceUsd,
          quantity: Math.min(maxStock, quantity),
          max_stock: maxStock,
          variant_label: variantLabel,
        },
      ];
    });

    showToast(`«${product.name}» زیادکرا بۆ سەبەتەی کڕین`);
  };

  const handleUpdateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(item.max_stock, next) };
        })
        .filter(Boolean) as ShopCartItem[]
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // فلتەر و ڕیزکردنی کاڵاکان
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minP = minPrice !== '' ? Number(minPrice) : null;
    const maxP = maxPrice !== '' ? Number(maxPrice) : null;

    const list = products.filter((p) => {
      if (selectedCategoryId && p.category_id !== selectedCategoryId) return false;
      if (selectedType !== 'all' && p.type !== selectedType) return false;
      if (selectedBrand && (p.brand || '').toLowerCase() !== selectedBrand.toLowerCase()) return false;
      if (inStockOnly && p.stock_quantity <= 0) return false;
      if (minP !== null && !isNaN(minP) && p.sell_price_usd < minP) return false;
      if (maxP !== null && !isNaN(maxP) && p.sell_price_usd > maxP) return false;
      if (q) {
        const hay = `${p.name} ${p.brand || ''} ${p.model || ''} ${p.category_name || ''} ${p.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price_asc':
        sorted.sort((a, b) => a.sell_price_usd - b.sell_price_usd);
        break;
      case 'price_desc':
        sorted.sort((a, b) => b.sell_price_usd - a.sell_price_usd);
        break;
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'newest':
      default:
        // بەردەستەکان پێش نەماوەکان و نوێترینەکان لە پێشەوە
        sorted.sort((a, b) => {
          const aStock = a.stock_quantity > 0 ? 0 : 1;
          const bStock = b.stock_quantity > 0 ? 0 : 1;
          if (aStock !== bStock) return aStock - bStock;
          return b.id - a.id;
        });
        break;
    }
    return sorted;
  }, [
    products,
    searchQuery,
    selectedCategoryId,
    selectedType,
    selectedBrand,
    minPrice,
    maxPrice,
    inStockOnly,
    sortBy,
  ]);

  const activeFiltersCount = [
    selectedCategoryId !== null,
    selectedType !== 'all',
    selectedBrand !== '',
    minPrice !== '',
    maxPrice !== '',
    inStockOnly,
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategoryId(null);
    setSelectedType('all');
    setSelectedBrand('');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setSortBy('newest');
  };

  const cartTotalCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotalUsd = cart.reduce((sum, i) => sum + i.unit_price_usd * i.quantity, 0);
  const availableProductsCount = products.filter((p) => p.stock_quantity > 0).length;

  const openDirectWhatsApp = () => {
    const url = buildWhatsAppUrl(
      shop,
      `سڵاو ${shop.shop_name} 👋\nپرسیارێکم هەیە دەربارەی کاڵاکانی فرۆشگاکەتان.`
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const scrollToCatalog = () => {
    document.getElementById('shop-catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      className={`min-h-screen w-full overflow-x-clip transition-colors duration-300 select-text ${
        isDark
          ? 'bg-[#070b14] text-slate-100'
          : 'bg-[#f8fafc] text-slate-900'
      }`}
    >
      {/* نۆتیفیکەیشنی زیادکردن بۆ سەبەتە */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100vw-2rem)] animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="px-4 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold shadow-2xl shadow-emerald-600/30 flex items-center gap-2 border border-emerald-400/40">
            <Check className="w-4 h-4 shrink-0" />
            <span className="truncate">{toast}</span>
          </div>
        </div>
      )}

      {/* ==================== ١. سەرپەڕی سەرەکی (Sticky Luxury Navbar) ==================== */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors ${
          isDark
            ? 'bg-[#070b14]/85 border-slate-800/80'
            : 'bg-white/90 border-slate-200/80 shadow-xs'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-2 sm:gap-3">
          {/* لۆگۆ و ناوی دوکان */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-sky-500 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-indigo-600/25 shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black leading-tight truncate">
                {shop.shop_name}
              </h1>
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className={`truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  فرۆشگای ئۆنڵاین • واتسئەپ
                </span>
              </div>
            </div>
          </div>

          {/* گەڕانی خێرا لە دێسکتۆپ */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="گەڕان بۆ مۆبایل، براند یان ئێکسسوارات..."
                className={`w-full rounded-2xl py-2.5 pr-4 pl-10 text-xs font-medium border transition-all focus:outline-none ${
                  isDark
                    ? 'bg-slate-900/90 border-slate-800 text-white placeholder-slate-400 focus:border-indigo-500 focus:bg-slate-900'
                    : 'bg-slate-100/90 border-slate-200 text-slate-900 placeholder-slate-500 focus:border-indigo-500 focus:bg-white'
                }`}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${
                    isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              )}
            </div>
          </div>

          {/* دوگمەکانی لای چەپ: گۆڕینی دراو، دۆخی تاریک/ڕووناک، سەبەتە */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* گۆڕینی نیشاندانی سەرەکی دۆلار / دینار */}
            <button
              type="button"
              onClick={() =>
                setCurrencyMode((m) => (m === 'both_usd' ? 'both_iqd' : 'both_usd'))
              }
              title="گۆڕینی نرخی سەرەکی (دۆلار / دینار)"
              className={`flex items-center gap-1 px-2.5 sm:px-3 py-2 rounded-xl text-[11px] font-bold border transition-colors ${
                isDark
                  ? 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-200'
                  : 'bg-slate-100 border-slate-200 hover:bg-slate-200/70 text-slate-700'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span className="hidden sm:inline">{currencyMode === 'both_usd' ? 'دۆلار ($)' : 'دینار (د.ع)'}</span>
              <span className="sm:hidden">{currencyMode === 'both_usd' ? '$' : 'د.ع'}</span>
            </button>

            {/* گۆڕینی دۆخی تاریک و ڕووناک */}
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={isDark ? 'گۆڕین بۆ دۆخی ڕووناک' : 'گۆڕین بۆ دۆخی تاریک'}
              className={`p-2 sm:p-2.5 rounded-xl border transition-all ${
                isDark
                  ? 'bg-slate-900 border-slate-800 hover:bg-slate-800 text-amber-400'
                  : 'bg-slate-100 border-slate-200 hover:bg-slate-200/70 text-indigo-600'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* دوگمەی سەبەتەی کڕین */}
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white text-xs font-extrabold shadow-lg shadow-indigo-600/25 transition-all active:scale-95"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">سەبەتە</span>
              {cartTotalCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white text-indigo-700 text-[10px] font-black font-mono ltr-num min-w-[20px] text-center">
                  {cartTotalCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* گەڕانی مۆبایل */}
        <div className="md:hidden px-3 pb-3">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="گەڕان لەناو هەموو کاڵاکان..."
              className={`w-full rounded-xl py-2.5 pr-3.5 pl-9 text-xs border focus:outline-none ${
                isDark
                  ? 'bg-slate-900 border-slate-800 text-white placeholder-slate-500 focus:border-indigo-500'
                  : 'bg-slate-100 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white'
              }`}
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${
                  isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
          </div>
        </div>
      </header>

      {/* ==================== ٢. بەشی پێشوازی لوکس (Luxury Hero Showcase) ==================== */}
      <section className="relative overflow-hidden">
        {/* ڕووناکی پاشبنەما */}
        <div className="absolute -top-24 right-1/4 w-[420px] h-[420px] bg-indigo-600/15 rounded-full blur-[110px] pointer-events-none" />
        <div className="absolute top-10 left-1/4 w-[360px] h-[360px] bg-emerald-500/10 rounded-full blur-[110px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 pb-3 sm:pt-10 sm:pb-8 relative z-10">
          <div
            className={`rounded-2xl sm:rounded-3xl border p-4 sm:p-10 relative overflow-hidden text-right ${
              isDark
                ? 'bg-gradient-to-bl from-slate-900/95 via-slate-900/80 to-indigo-950/50 border-slate-800/90 shadow-2xl shadow-black/40'
                : 'bg-gradient-to-bl from-white via-indigo-50/40 to-sky-50/70 border-slate-200/90 shadow-xl shadow-slate-200/60'
            }`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 items-center">
              <div className="lg:col-span-8 space-y-3 sm:space-y-5">
                <div className="flex flex-wrap items-center justify-start gap-1.5 sm:gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold border ${
                      isDark
                        ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300'
                        : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span>نوێترین کاڵاکانی {shop.shop_name}</span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-bold border ${
                      isDark
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    }`}
                  >
                    <DollarSign className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                    <span className="font-mono ltr-num">
                      $100 = {exchangeRate.toLocaleString('en-US')} د.ع
                    </span>
                  </span>
                </div>

                <h2 className="text-lg sm:text-4xl lg:text-[42px] font-black leading-[1.35]">
                  مۆبایل و پێداویستییە دڵخوازەکانت{' '}
                  <span className="bg-gradient-to-l from-indigo-500 via-sky-500 to-emerald-500 bg-clip-text text-transparent">
                    بە ئاسانی هەڵبژێرە و داوای بکە
                  </span>
                </h2>

                <p
                  className={`hidden sm:block text-sm max-w-2xl leading-relaxed ${
                    isDark ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {shop.shop_tagline} — هەموو نرخەکان بە دۆلار و دیناری عێراقی نوێکراوەنەتەوە، دەتوانیت کاڵاکانت بخەیتە سەبەتە و ڕاستەوخۆ بە واتسئەپ داوایان بکەیت.
                </p>

                <div className="flex flex-wrap items-center justify-start gap-2 sm:gap-3 pt-0.5">
                  <button
                    type="button"
                    onClick={scrollToCatalog}
                    className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white text-xs sm:text-sm font-black shadow-xl shadow-indigo-600/25 transition-all active:scale-95"
                  >
                    هەموو کاڵاکان ({products.length})
                  </button>

                  <button
                    type="button"
                    onClick={openDirectWhatsApp}
                    className={`px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-extrabold border flex items-center gap-1.5 sm:gap-2 transition-all ${
                      isDark
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>واتسئەپ</span>
                  </button>

                  <a
                    href={shopLocationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-extrabold border flex items-center gap-1.5 sm:gap-2 transition-all ${
                      isDark
                        ? 'bg-sky-500/15 border-sky-500/35 text-sky-300 hover:bg-sky-500/25'
                        : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
                    }`}
                  >
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>نەخشە</span>
                  </a>
                </div>
              </div>

              {/* کارتەکانی ئامار و متمانە (تەنها لە تابلێت و دێسکتۆپ؛ لە مۆبایل کاڵاکان یەکسەر دەردەکەون) */}
              <div className="hidden sm:grid lg:col-span-4 grid-cols-2 gap-3">
                {[
                  {
                    icon: Package,
                    title: `${availableProductsCount} کاڵا`,
                    sub: 'بەردەست لە کۆگا',
                    color: 'text-indigo-500',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'گەرەنتی ئەسڵی',
                    sub: 'پشکنینی وردی ئامێر',
                    color: 'text-emerald-500',
                  },
                  {
                    icon: Truck,
                    title: 'گەیاندنی خێرا',
                    sub: 'بۆ هەموو شارەکان',
                    color: 'text-sky-500',
                  },
                  {
                    icon: MessageCircle,
                    title: 'داواکردنی ئاسان',
                    sub: 'ڕاستەوخۆ بە واتسئەپ',
                    color: 'text-teal-500',
                  },
                ].map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={idx}
                      className={`p-4 rounded-2xl border backdrop-blur-md ${
                        isDark
                          ? 'bg-slate-950/60 border-slate-800/90'
                          : 'bg-white/85 border-slate-200/80 shadow-xs'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${stat.color} mb-2`} />
                      <div className="text-sm font-black">{stat.title}</div>
                      <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {stat.sub}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== ٣. پۆلێنەکان و فلتەر و کەتەلۆگ ==================== */}
      <main id="shop-catalog" className="max-w-7xl mx-auto px-3 sm:px-6 pb-24 space-y-4 sm:space-y-6">
        {/* پۆلێنەکان (Category Pills) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCategoryId(null)}
            className={`shrink-0 px-4 py-2.5 rounded-2xl text-xs font-extrabold border transition-all flex items-center gap-2 ${
              selectedCategoryId === null
                ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white border-transparent shadow-lg shadow-indigo-600/20'
                : isDark
                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 shadow-2xs'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>هەموو کاڵاکان</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ltr-num ${
                selectedCategoryId === null
                  ? 'bg-white/20 text-white'
                  : isDark
                  ? 'bg-slate-800 text-slate-400'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {products.length}
            </span>
          </button>

          {categories
            .filter((c) => c.product_count > 0 || selectedCategoryId === c.id)
            .map((cat) => {
              const Icon = renderCategoryIcon(cat.icon);
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(active ? null : cat.id)}
                  className={`shrink-0 px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all flex items-center gap-2 ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white border-transparent shadow-lg shadow-indigo-600/20'
                      : isDark
                      ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 opacity-80" />
                  <span>{cat.name_ku}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ltr-num ${
                      active
                        ? 'bg-white/20 text-white'
                        : isDark
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {cat.product_count}
                  </span>
                </button>
              );
            })}
        </div>

        {/* هێڵی فلتەر و ڕیزکردن */}
        <div
          className={`p-3.5 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
            isDark
              ? 'bg-slate-900/80 border-slate-800/90'
              : 'bg-white border-slate-200/90 shadow-xs'
          }`}
        >
          {/* فلتەری جۆر */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'هەمووی' },
              { id: 'phone', label: 'مۆبایل و تابلێت' },
              { id: 'accessory', label: 'ئێکسسوارات' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedType(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  selectedType === tab.id
                    ? isDark
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                      : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : isDark
                    ? 'text-slate-400 hover:bg-slate-800'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setInStockOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                inStockOnly
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                  : isDark
                  ? 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              تەنها بەردەستەکان
            </button>
          </div>

          {/* دوگمەی فلتەری زیاتر + ڕیزکردن */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFiltersPanel((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                showFiltersPanel || activeFiltersCount > 0
                  ? isDark
                    ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  : isDark
                  ? 'bg-slate-950 border-slate-800 text-slate-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>فلتەری نرخ و براند</span>
              {activeFiltersCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center font-mono">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold border focus:outline-none ${
                  isDark
                    ? 'bg-slate-950 border-slate-800 text-slate-200'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <option value="newest">نوێترین و بەردەستەکان</option>
                <option value="price_asc">نرخ: کەمترین بۆ زۆرترین</option>
                <option value="price_desc">نرخ: زۆرترین بۆ کەمترین</option>
                <option value="name">بەپێی ناو (A-Z)</option>
              </select>
            </div>
          </div>
        </div>

        {/* پەنێڵی فلتەری نرخ و براند */}
        {showFiltersPanel && (
          <div
            className={`p-4 rounded-2xl border grid grid-cols-1 md:grid-cols-12 gap-4 items-end animate-in fade-in duration-150 ${
              isDark
                ? 'bg-slate-900/90 border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="md:col-span-6 space-y-2">
              <div className="text-xs font-bold opacity-80">فلتەر بەپێی براند (Brand):</div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedBrand('')}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                    selectedBrand === ''
                      ? 'bg-indigo-600 text-white border-transparent'
                      : isDark
                      ? 'bg-slate-950 border-slate-800 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  هەموو براندەکان
                </button>
                {brands.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setSelectedBrand(selectedBrand === b ? '' : b)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                      selectedBrand === b
                        ? 'bg-indigo-600 text-white border-transparent'
                        : isDark
                        ? 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            <div className="md:col-span-4 grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold opacity-80 mb-1">
                  کەمترین نرخ ($):
                </label>
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="0"
                  dir="ltr"
                  className={`w-full rounded-xl px-3 py-2 text-xs font-mono border focus:outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-white focus:border-indigo-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                  }`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold opacity-80 mb-1">
                  زۆرترین نرخ ($):
                </label>
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="2000"
                  dir="ltr"
                  className={`w-full rounded-xl px-3 py-2 text-xs font-mono border focus:outline-none ${
                    isDark
                      ? 'bg-slate-950 border-slate-800 text-white focus:border-indigo-500'
                      : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                  }`}
                />
              </div>
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                type="button"
                onClick={clearAllFilters}
                className="w-full py-2 px-3 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 transition-colors"
              >
                سڕینەوەی فلتەر
              </button>
            </div>
          </div>
        )}

        {/* دۆخی بارکردن یان هەڵە یان لیستی کاڵاکان */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className={`rounded-3xl border overflow-hidden animate-pulse ${
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
                }`}
              >
                <div className={`h-52 ${isDark ? 'bg-slate-800/70' : 'bg-slate-100'}`} />
                <div className="p-4 space-y-3">
                  <div className={`h-4 w-2/3 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
                  <div className={`h-3 w-1/2 rounded-lg ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`} />
                  <div className={`h-9 w-full rounded-xl ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            className={`p-10 rounded-3xl border text-center space-y-3 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <div className="text-rose-500 font-bold text-sm">{error}</div>
            <button
              type="button"
              onClick={loadCatalog}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>دووبارە هەوڵدانەوە</span>
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div
            className={`p-12 rounded-3xl border text-center space-y-3 ${
              isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-slate-200'
            }`}
          >
            <Package className="w-12 h-12 mx-auto text-slate-400 opacity-60" strokeWidth={1.5} />
            <h3 className="text-base font-black">هیچ کاڵایەک بەم مەرجانە نەدۆزرایەوە</h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {products.length === 0
                ? 'هێشتا هیچ کاڵایەک لە کۆگای سیستەمەکەدا تۆمار نەکراوە.'
                : 'تکایە وشەیەکی تر بنووسە یان فلتەرەکان بسڕەوە.'}
            </p>
            {products.length > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
              >
                پیشاندانی هەموو کاڵاکان
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs px-1">
              <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                پیشاندانی <b className={isDark ? 'text-white' : 'text-slate-900'}>{filteredProducts.length}</b> کاڵا
              </span>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-indigo-500 hover:underline font-bold"
                >
                  لابردنی هەموو فلتەرەکان
                </button>
              )}
            </div>

            {/* تۆڕی کارتی کاڵاکان (Luxury Product Grid — 2-col on mobile!) */}
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-5">
              {filteredProducts.map((product) => {
                const isOut = product.stock_quantity <= 0;
                const isLow = product.stock_quantity > 0 && product.stock_quantity <= 3;
                const priceIqd = usdToIqd(product.sell_price_usd, exchangeRate);
                const hasMultipleVariants = product.variants && product.variants.length > 1;
                const singleVariant =
                  product.variants && product.variants.length === 1 ? product.variants[0] : null;

                return (
                  <article
                    key={product.id}
                    className={`group rounded-2xl sm:rounded-3xl border overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 ${
                      isDark
                        ? 'bg-slate-900/85 border-slate-800/90 hover:border-indigo-500/50 hover:shadow-2xl hover:shadow-indigo-950/50'
                        : 'bg-white border-slate-200/90 hover:border-indigo-300 hover:shadow-xl hover:shadow-slate-200/80'
                    }`}
                  >
                    {/* وێنە و تاگەکان */}
                    <div
                      onClick={() => setSelectedProduct(product)}
                      className="relative cursor-pointer"
                    >
                      <ProductVisual
                        product={product}
                        theme={theme}
                        size="card"
                        className="w-full h-32 sm:h-52"
                      />

                      {/* تاگی پۆلێن لە لای ڕاست */}
                      <div className="hidden sm:flex absolute top-3 right-3 z-20 flex-col gap-1.5 items-start">
                        {product.category_name && (
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold backdrop-blur-md border whitespace-nowrap ${
                              isDark
                                ? 'bg-slate-950/75 border-white/10 text-slate-200'
                                : 'bg-white/90 border-slate-200/90 text-slate-700 shadow-2xs'
                            }`}
                          >
                            {product.category_name}
                          </span>
                        )}
                      </div>

                      {/* تاگی کۆگا لە لای چەپ */}
                      <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-20">
                        <span
                          className={`inline-block whitespace-nowrap px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-extrabold backdrop-blur-md ${
                            isOut
                              ? 'bg-rose-500/90 text-white'
                              : isLow
                              ? 'bg-amber-500/90 text-slate-950'
                              : 'bg-emerald-500/90 text-white'
                          }`}
                        >
                          {isOut
                            ? 'نەماوە'
                            : isLow
                            ? `${product.stock_quantity} دانە`
                            : 'بەردەستە'}
                        </span>
                      </div>

                      {/* دوگمەی بینینی خێرا لەسەر Hover */}
                      <div className="hidden sm:flex absolute inset-x-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity duration-200 justify-center">
                        <span className="px-3 py-1.5 rounded-xl bg-slate-950/80 text-white text-[11px] font-bold backdrop-blur-md border border-white/15 inline-flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5" />
                          <span>بینینی وردەکاری</span>
                        </span>
                      </div>
                    </div>

                    {/* زانیاری کارت */}
                    <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between gap-2 sm:gap-3.5 text-right">
                      <div className="space-y-1">
                        {product.brand && (
                          <div className="text-[9px] sm:text-[10px] font-extrabold uppercase text-indigo-500 truncate">
                            {product.brand}
                          </div>
                        )}
                        <h3
                          onClick={() => setSelectedProduct(product)}
                          className="text-xs sm:text-sm font-black leading-snug line-clamp-2 cursor-pointer hover:text-indigo-500 transition-colors"
                        >
                          {product.name}
                        </h3>

                        {/* پیشاندانی کورتی بژاردەکانی مۆبایل (بیرگە / ڕەنگ / نوێ-بەکارهاتوو) */}
                        {product.variants && product.variants.length > 0 && (
                          <div className="hidden sm:flex flex-wrap gap-1 pt-1">
                            {product.variants.slice(0, 2).map((v, i) => (
                              <span
                                key={i}
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                  isDark
                                    ? 'bg-slate-800/90 text-slate-300'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {[v.storage, v.color, v.condition === 'used' ? 'بەکارهاتوو' : 'نوێ']
                                  .filter(Boolean)
                                  .join(' • ')}
                              </span>
                            ))}
                            {product.variants.length > 2 && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold text-indigo-500 bg-indigo-500/10">
                                +{product.variants.length - 2} بژاردە
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* نرخ بە دۆلار و دینار + دوگمەکان */}
                      <div className="space-y-2 sm:space-y-3 pt-2 border-t border-slate-500/10">
                        <div className="flex items-end justify-between gap-1">
                          <div className="min-w-0">
                            {currencyMode === 'both_usd' ? (
                              <>
                                <div className="text-sm sm:text-lg font-black font-mono ltr-num text-emerald-500 leading-none">
                                  {formatUsd(product.sell_price_usd)}
                                </div>
                                <div
                                  className={`text-[10px] sm:text-[11px] font-semibold font-mono ltr-num mt-1 truncate ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                  }`}
                                >
                                  {formatIqd(priceIqd)}
                                </div>
                              </>
                            ) : (
                              <>
                                <div className="text-xs sm:text-base font-black font-mono ltr-num text-emerald-500 leading-none truncate">
                                  {formatIqd(priceIqd)}
                                </div>
                                <div
                                  className={`text-[10px] sm:text-[11px] font-semibold font-mono ltr-num mt-1 ${
                                    isDark ? 'text-slate-400' : 'text-slate-500'
                                  }`}
                                >
                                  {formatUsd(product.sell_price_usd)}
                                </div>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className={`hidden sm:flex p-2 rounded-xl border transition-colors ${
                              isDark
                                ? 'bg-slate-950 border-slate-800 hover:bg-slate-800 text-slate-300'
                                : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                            }`}
                            title="وردەکاری کاڵا"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={isOut}
                          onClick={() => {
                            if (hasMultipleVariants) {
                              setSelectedProduct(product);
                            } else {
                              handleAddToCart(product, singleVariant, 1);
                            }
                          }}
                          className={`w-full py-2 sm:py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 sm:gap-1.5 transition-all active:scale-[0.98] ${
                            isOut
                              ? isDark
                                ? 'bg-slate-800/60 text-slate-500 cursor-not-allowed'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white shadow-md shadow-indigo-600/20'
                          }`}
                        >
                          {isOut ? (
                            <span>نەماوە</span>
                          ) : hasMultipleVariants ? (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                              <span className="hidden sm:inline">هەڵبژاردنی ڕەنگ و بیرگە</span>
                              <span className="sm:hidden">هەڵبژاردن</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5 shrink-0" />
                              <span className="hidden sm:inline">زیادکردن بۆ سەبەتە</span>
                              <span className="sm:hidden">بۆ سەبەتە</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </main>

      {/* ==================== ٤. بەشی لۆکەیشن و نەخشەی دوکان (Google Maps Location) ==================== */}
      <section id="shop-location" className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div
          className={`rounded-3xl border overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
            isDark
              ? 'bg-slate-900/85 border-slate-800/90 shadow-2xl shadow-black/30'
              : 'bg-white border-slate-200/90 shadow-lg shadow-slate-200/50'
          }`}
        >
          {/* زانیاری ناونیشان و دوگمەی ئاراستەکردن */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                  isDark
                    ? 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                    : 'bg-sky-50 border-sky-200 text-sky-700'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>ناونیشان و لۆکەیشنی دوکان</span>
              </span>

              <h3 className="text-xl sm:text-2xl font-black leading-snug">
                سەردانی پێشانگای {shop.shop_name} بکە
              </h3>

              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                دەتوانیت ڕاستەوخۆ سەردانی دوکانمان بکەیت بۆ بینین و تاقیکردنەوەی ئامێرەکان یان وەرگرتنی داواکارییەکەت، کلیک لە دوگمەی خوارەوە بکە بۆ ئاراستەکردن لەسەر نەخشەی گووگڵ.
              </p>

              <div className="space-y-2.5 pt-1 text-xs sm:text-sm">
                <div
                  className={`p-3 rounded-2xl border flex items-start gap-2.5 ${
                    isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">{shop.shop_address}</div>
                    <div className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      پێشانگای روئیا (Peshangai Ruaia)
                    </div>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-2xl border flex items-center gap-2.5 ${
                    isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono ltr-num font-bold text-xs">
                    <a href={`tel:${shop.shop_phone_1.replace(/\s+/g, '')}`} className="hover:text-emerald-500 transition-colors">
                      {shop.shop_phone_1}
                    </a>
                    {shop.shop_phone_2 && (
                      <>
                        <span className="opacity-40">•</span>
                        <a href={`tel:${shop.shop_phone_2.replace(/\s+/g, '')}`} className="hover:text-emerald-500 transition-colors">
                          {shop.shop_phone_2}
                        </a>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={shopLocationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 min-w-[180px] py-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white text-xs sm:text-sm font-black shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <Navigation className="w-4 h-4 shrink-0" />
                <span>کردنەوە لە Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
              </a>

              <button
                type="button"
                onClick={openDirectWhatsApp}
                className="py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>واتسئەپ</span>
              </button>
            </div>
          </div>

          {/* نەخشەی کارلێککەری Google Maps */}
          <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[340px] lg:min-h-full border-t lg:border-t-0 lg:border-r border-slate-500/15">
            <iframe
              title="لۆکەیشنی پێشانگای روئیا لە Google Maps"
              src={DEFAULT_MAP_EMBED_URL}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className="w-full h-full min-h-[260px] sm:min-h-[340px] border-0"
            />
          </div>
        </div>
      </section>

      {/* ==================== ٥. باڕی خوارەوەی سەبەتە لەسەر مۆبایل ==================== */}
      {cartTotalCount > 0 && !isCartOpen && (
        <div className="fixed bottom-4 inset-x-4 sm:hidden z-40">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-2xl shadow-emerald-600/40 flex items-center justify-between border border-emerald-400/30"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-white/20 flex items-center justify-center text-xs font-black font-mono">
                {cartTotalCount}
              </div>
              <span className="text-xs font-black">بینینی سەبەتە و ناردن بە واتسئەپ</span>
            </div>
            <span className="text-sm font-black font-mono ltr-num">{formatUsd(cartTotalUsd)}</span>
          </button>
        </div>
      )}

      {/* ==================== ٦. فووتر (Luxury Storefront Footer) ==================== */}
      <footer
        className={`border-t pt-10 ${cartTotalCount > 0 ? 'pb-24 sm:pb-10' : 'pb-10'} ${
          isDark
            ? 'bg-slate-950 border-slate-800/80 text-slate-400'
            : 'bg-white border-slate-200 text-slate-600'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center text-white">
                <Smartphone className="w-4 h-4" />
              </div>
              <span className={`text-sm font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {shop.shop_name}
              </span>
            </div>
            <p className="text-xs leading-relaxed opacity-80">{shop.shop_tagline}</p>
          </div>

          <div className="space-y-2 text-xs">
            <a
              href={shopLocationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-indigo-500 transition-colors"
            >
              <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>{shop.shop_address}</span>
              <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
            </a>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="font-mono ltr-num font-bold">
                {shop.shop_phone_1}
                {shop.shop_phone_2 ? ` • ${shop.shop_phone_2}` : ''}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap md:justify-end items-center gap-2.5">
            <a
              href={shopLocationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                isDark
                  ? 'bg-sky-500/10 border-sky-500/30 hover:bg-sky-500/20 text-sky-300'
                  : 'bg-sky-50 border-sky-200 hover:bg-sky-100 text-sky-700'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>نەخشە</span>
            </a>

            <button
              type="button"
              onClick={openDirectWhatsApp}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>چات لە واتسئەپ</span>
            </button>

            <a
              href="/"
              className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-colors ${
                isDark
                  ? 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                  : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
              }`}
              title="چوونەژوورەوەی بەڕێوەبەران (POS)"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>سیستەمی بەڕێوەبردن</span>
            </a>
          </div>
        </div>
      </footer>

      {/* مۆداڵی وردەکاری کاڵا */}
      <ProductDetailModal
        product={selectedProduct}
        shop={shop}
        theme={theme}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      {/* سەبەتەی کڕین و فۆرمی واتسئەپ */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        shop={shop}
        theme={theme}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
      />
    </div>
  );
};
