import React, { useState, useEffect } from 'react';
import { Product, Category, PhoneItem } from '../types';
import { api } from '../api/client';
import { 
  Package, 
  Smartphone, 
  Plus, 
  Search, 
  Edit3, 
  Barcode, 
  AlertTriangle, 
  Check, 
  X, 
  Eye,
  ShieldCheck,
  RefreshCw,
  Trash2,
  FolderPlus,
  BatteryCharging
} from 'lucide-react';

export const InventoryView: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // فلتەر و گەڕان
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // مۆداڵی زیادکردنی کاڵا
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // مۆداڵی زیادکردنی پۆلێنی نوێ
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCatNameKu, setNewCatNameKu] = useState('');
  const [newCatType, setNewCatType] = useState<'phone' | 'accessory'>('accessory');

  // فۆرمی کاڵا
  const [formData, setFormData] = useState({
    name: '',
    barcode: '',
    category_id: '',
    brand: '',
    model: '',
    type: 'phone' as 'phone' | 'accessory',
    cost_price_usd: 0,
    sell_price_usd: 0,
    stock_quantity: 0,
    min_stock_alert: 3,
    notes: '',
    image_url: '',
  });

  // مۆداڵی بەڕێوەبردنی IMEI مۆبایلەکان
  const [selectedProductForPhones, setSelectedProductForPhones] = useState<Product | null>(null);
  const [phonesList, setPhonesList] = useState<PhoneItem[]>([]);
  const [showPhoneModal, setShowPhoneModal] = useState(false);

  // فۆرمی زیادکردنی ئامێری مۆبایل بە IMEI
  const [imeiForm, setImeiForm] = useState({
    imei_1: '',
    imei_2: '',
    serial_number: '',
    color: '',
    storage: '128GB',
    condition: 'new' as 'new' | 'used',
    battery_health: 100,
    cost_price_usd: 0,
    sell_price_usd: 0,
    notes: '',
  });

  useEffect(() => {
    loadInventory();
  }, [lowStockOnly]);

  async function loadInventory() {
    setLoading(true);
    try {
      const [prodsRes, catsRes] = await Promise.all([
        api.getProducts({ low_stock: lowStockOnly ? 'true' : '' }),
        api.getCategories(),
      ]);
      if (prodsRes.success) setProducts(prodsRes.products);
      if (catsRes.success) setCategories(catsRes.categories);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  // پاشەکەوتکردنی کاڵای نوێ یان دەستکاریکراو
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct.id, {
          ...formData,
          category_id: formData.category_id ? Number(formData.category_id) : null,
        });
      } else {
        await api.createProduct({
          ...formData,
          category_id: formData.category_id ? Number(formData.category_id) : null,
        });
      }
      setShowAddProductModal(false);
      setEditingProduct(null);
      resetForm();
      loadInventory();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە پاشەکەوتکردنی کاڵا');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      barcode: '',
      category_id: '',
      brand: '',
      model: '',
      type: 'phone',
      cost_price_usd: 0,
      sell_price_usd: 0,
      stock_quantity: 0,
      min_stock_alert: 3,
      notes: '',
      image_url: '',
    });
  };

  // کردنەوەی مۆداڵی IMEI بۆ مۆبایل
  const handleOpenPhoneModal = async (product: Product) => {
    setSelectedProductForPhones(product);
    setImeiForm({
      imei_1: '',
      imei_2: '',
      serial_number: '',
      color: '',
      storage: '128GB',
      condition: 'new',
      battery_health: 100,
      cost_price_usd: product.cost_price_usd,
      sell_price_usd: product.sell_price_usd,
      notes: '',
    });
    try {
      const res = await api.getProduct(product.id);
      if (res.success) {
        setPhonesList(res.phones || []);
      }
    } catch (err) {
      console.error(err);
    }
    setShowPhoneModal(true);
  };

  // زیادکردنی ئامێری نوێ بە IMEI
  const handleAddImei = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductForPhones || !imeiForm.imei_1) return;

    try {
      const res = await api.addPhoneItem(selectedProductForPhones.id, imeiForm);
      if (res.success) {
        // نوێکردنەوەی لیستی مۆبایلەکان
        const updatedRes = await api.getProduct(selectedProductForPhones.id);
        if (updatedRes.success) {
          setPhonesList(updatedRes.phones || []);
        }
        setImeiForm({
          ...imeiForm,
          imei_1: '',
          imei_2: '',
          serial_number: '',
          notes: '',
        });
        loadInventory();
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە زیادکردنی IMEI');
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`ئایا دڵنیایت لە سڕینەوەی (${product.name}) لە لیستی کۆگا؟`)) return;
    try {
      await api.deleteProduct(product.id);
      loadInventory();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە سڕینەوەی کاڵا');
    }
  };

  const handleDeletePhoneImei = async (phoneId: number) => {
    if (!selectedProductForPhones) return;
    if (!confirm('ئایا دڵنیایت لە سڕینەوەی ئەم ئامێرە لە کۆگا؟')) return;
    try {
      await api.deletePhoneItem(phoneId);
      const updatedRes = await api.getProduct(selectedProductForPhones.id);
      if (updatedRes.success) setPhonesList(updatedRes.phones || []);
      loadInventory();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە سڕینەوەی ئامێر');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatNameKu.trim()) return;
    try {
      await api.createCategory({ name_ku: newCatNameKu.trim(), type: newCatType });
      setNewCatNameKu('');
      setShowCategoryModal(false);
      loadInventory();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە زیادکردنی پۆلێن');
    }
  };

  const filtered = products.filter((p) => {
    const matchesSearch = searchQuery
      ? p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.brand?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode?.includes(searchQuery)
      : true;
    const matchesCategory = selectedCategory ? String(p.category_id) === selectedCategory : true;
    const matchesType = selectedType ? p.type === selectedType : true;
    return matchesSearch && matchesCategory && matchesType;
  });

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-950 text-slate-100">
      {/* هێڵی سەرەوە: ناونیشان و دوگمەی زیادکردن */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">بەشی کۆگا و کاڵاکان</h2>
          <p className="text-xs text-slate-400 mt-0.5">بەڕێوەبردنی مۆبایل بە IMEI، ئێکسسوارات بە بارکۆد، و نرخی کڕین و فرۆشتن</p>
        </div>

        <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCategoryModal(true)}
            className="px-3.5 py-2.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold border border-slate-700 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4 text-sky-400 shrink-0" />
            <span>پۆلێنی نوێ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              resetForm();
              setEditingProduct(null);
              setShowAddProductModal(true);
            }}
            className="px-3.5 sm:px-4 py-2.5 sm:py-2 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>زیادکردنی کاڵا</span>
          </button>
        </div>
      </div>

      {/* هێڵی فلتەرەکان */}
      <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2.5 text-xs">
        {/* گەڕان */}
        <div className="relative sm:col-span-2 lg:flex-1 lg:min-w-[200px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="گەڕان بە ناو، براند یان بارکۆد..."
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:py-2 pl-8 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3 sm:top-2.5" />
        </div>

        {/* فلتەری پۆلێن */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="w-full lg:w-auto bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:py-2 text-xs text-slate-300 focus:outline-none"
        >
          <option value="">هەموو پۆلێنەکان</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name_ku}</option>
          ))}
        </select>

        {/* فلتەری جۆر */}
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="w-full lg:w-auto bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:py-2 text-xs text-slate-300 focus:outline-none"
        >
          <option value="">هەردوو جۆر (مۆبایل و ئێکسسوارات)</option>
          <option value="phone">تەنها مۆبایل و تابلێت</option>
          <option value="accessory">تەنها ئێکسسوارات</option>
        </select>

        {/* دوگمەی تەنها کاڵا کەمبووەکان */}
        <button
          type="button"
          onClick={() => setLowStockOnly(!lowStockOnly)}
          className={`w-full sm:col-span-2 lg:w-auto px-3 py-2.5 sm:py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
            lowStockOnly
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'bg-slate-950 text-slate-400 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>تەنها کەمبووەکان</span>
        </button>
      </div>

      {/* لیستی کارتی مۆبایل */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">بارکردن...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            هیچ کاڵایەک نەدۆزرایەوە.
          </div>
        ) : (
          filtered.map((p) => {
            const isLow = p.stock_quantity <= p.min_stock_alert;
            const isOut = p.stock_quantity <= 0;
            const isPhone = p.type === 'phone';
            return (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-white text-sm leading-snug line-clamp-2">{p.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span>{p.brand} {p.model || ''}</span>
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isPhone ? 'bg-sky-500/15 text-sky-400' : 'bg-slate-800 text-slate-300'
                      }`}>
                        {p.category_name || (isPhone ? 'مۆبایل' : 'ئێکسسوارات')}
                      </span>
                    </div>
                  </div>
                  <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    isOut ? 'bg-rose-500/20 text-rose-400' : isLow ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/15 text-emerald-400'
                  }`}>
                    {p.stock_quantity} دانە
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 block">کڕین</span>
                    <span className="font-mono text-slate-300 ltr-num">${p.cost_price_usd}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">فرۆشتن</span>
                    <span className="font-mono font-black text-emerald-400 ltr-num">${p.sell_price_usd}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">بارکۆد</span>
                    <span className="font-mono text-slate-400 text-[10px] truncate block ltr-num">{p.barcode || '—'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isPhone && (
                    <button
                      type="button"
                      onClick={() => handleOpenPhoneModal(p)}
                      className="flex-1 py-2 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 rounded-xl font-bold flex items-center justify-center gap-1.5"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>ئامێرەکانی IMEI</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(p);
                      setFormData({
                        name: p.name,
                        barcode: p.barcode || '',
                        category_id: p.category_id ? String(p.category_id) : '',
                        brand: p.brand || '',
                        model: p.model || '',
                        type: p.type,
                        cost_price_usd: p.cost_price_usd,
                        sell_price_usd: p.sell_price_usd,
                        stock_quantity: p.stock_quantity,
                        min_stock_alert: p.min_stock_alert,
                        notes: p.notes || '',
                        image_url: p.image_url || '',
                      });
                      setShowAddProductModal(true);
                    }}
                    className={`${isPhone ? 'px-3.5' : 'flex-1'} py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold flex items-center justify-center gap-1.5`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>دەستکاری</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p)}
                    className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl"
                    title="سڕینەوەی کاڵا"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* خشتەی کاڵاکان (دێسکتۆپ) */}
      <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
              <tr>
                <th className="p-3.5">کاڵا و مۆدێل</th>
                <th className="p-3.5">جۆر / پۆلێن</th>
                <th className="p-3.5">بارکۆد</th>
                <th className="p-3.5 text-left">نرخی کڕین</th>
                <th className="p-3.5 text-left">نرخی فرۆشتن</th>
                <th className="p-3.5 text-center">عەدەدی کۆگا</th>
                <th className="p-3.5 text-center">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-500">
                    هیچ کاڵایەک نەدۆزرایەوە.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const isLow = p.stock_quantity <= p.min_stock_alert;
                  const isOut = p.stock_quantity <= 0;
                  const isPhone = p.type === 'phone';

                  return (
                    <tr key={p.id} className="hover:bg-slate-850/60 transition-colors">
                      <td className="p-3.5">
                        <div className="font-bold text-slate-200">{p.name}</div>
                        <div className="text-[11px] text-slate-400">{p.brand} {p.model || ''}</div>
                      </td>
                      <td className="p-3.5">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isPhone ? 'bg-sky-500/15 text-sky-400' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {p.category_name || (isPhone ? 'مۆبایل' : 'ئێکسسوارات')}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-slate-400">
                        {p.barcode || '—'}
                      </td>
                      <td className="p-3.5 text-left font-mono text-slate-400">
                        ${p.cost_price_usd}
                      </td>
                      <td className="p-3.5 text-left font-mono font-bold text-emerald-400">
                        ${p.sell_price_usd}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          isOut
                            ? 'bg-rose-500/20 text-rose-400'
                            : isLow
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-emerald-500/15 text-emerald-400'
                        }`}>
                          {p.stock_quantity} دانە
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isPhone && (
                            <button
                              type="button"
                              onClick={() => handleOpenPhoneModal(p)}
                              className="px-2.5 py-1 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                              title="بینین و زیادکردنی کۆدی IMEI"
                            >
                              <Smartphone className="w-3 h-3" />
                              <span>IMEI</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(p);
                              setFormData({
                                name: p.name,
                                barcode: p.barcode || '',
                                category_id: p.category_id ? String(p.category_id) : '',
                                brand: p.brand || '',
                                model: p.model || '',
                                type: p.type,
                                cost_price_usd: p.cost_price_usd,
                                sell_price_usd: p.sell_price_usd,
                                stock_quantity: p.stock_quantity,
                                min_stock_alert: p.min_stock_alert,
                                notes: p.notes || '',
                                image_url: p.image_url || '',
                              });
                              setShowAddProductModal(true);
                            }}
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                            title="دەستکاری"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                            title="سڕینەوەی کاڵا"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* مۆداڵی زیادکردن / دەستکاریکردنی کاڵا */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-100">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-4 sm:p-5 shadow-2xl overflow-y-auto max-h-[90dvh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <h3 className="text-sm font-black text-white">
                {editingProduct ? 'دەستکاریکردنی کاڵا' : 'زیادکردنی کاڵای نوێ بۆ کۆگا'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddProductModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-medium mb-1">ناوی کاڵا:</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    placeholder="بۆ نموونە: iPhone 15 Pro Max یان کەلەی ئەسڵی 20W"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">جۆری کاڵا:</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="phone">مۆبایل یان تابلێت</option>
                    <option value="accessory">ئێکسسوارات و پێداویستی</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">پۆلێن:</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="">دیاری نەکراوە</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_ku}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">براند (کۆمپانیا):</label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    placeholder="Apple, Samsung, Xiaomi..."
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">مۆدێل:</label>
                  <input
                    type="text"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    placeholder="A2848, SM-S928B..."
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">بارکۆد (Barcode):</label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    placeholder="بارکۆدی ئێکسسوارات"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">زەنگی کەمبوونەوە (Alert):</label>
                  <input
                    type="number"
                    value={formData.min_stock_alert}
                    onChange={(e) => setFormData({ ...formData, min_stock_alert: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">نرخی کڕین ($ USD):</label>
                  <input
                    type="number"
                    value={formData.cost_price_usd}
                    onChange={(e) => setFormData({ ...formData, cost_price_usd: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">نرخی فرۆشتن ($ USD):</label>
                  <input
                    type="number"
                    value={formData.sell_price_usd}
                    onChange={(e) => setFormData({ ...formData, sell_price_usd: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono font-bold text-emerald-400"
                  />
                </div>

                {formData.type === 'accessory' && (
                  <div className="sm:col-span-2">
                    <label className="block text-slate-300 font-medium mb-1">عەدەدی مەخزەن:</label>
                    <input
                      type="number"
                      value={formData.stock_quantity}
                      onChange={(e) => setFormData({ ...formData, stock_quantity: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-medium mb-1">لینکی وێنەی کاڵا (بژاردەیی - بۆ فرۆشگای ئۆنڵاین /shop):</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono text-left"
                    placeholder="https://example.com/iphone-15.jpg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddProductModal(false)}
                  className="px-4 py-2.5 bg-slate-800 text-slate-300 hover:text-white rounded-xl font-semibold"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold"
                >
                  {editingProduct ? 'نوێکردنەوە' : 'زیادکردنی کاڵا'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* مۆداڵی بەڕێوەبردنی IMEI مۆبایلەکان */}
      {showPhoneModal && selectedProductForPhones && (
        <div
          onClick={() => setShowPhoneModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-100"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl p-4 sm:p-5 shadow-2xl flex flex-col max-h-[90dvh]"
          >
            <div className="flex items-start justify-between pb-3 border-b border-slate-800 mb-3 gap-2 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-black text-white leading-snug">
                  ئامێرەکانی {selectedProductForPhones.name}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">کۆی ئامێرە بەردەستەکان لە مەخزەن: {phonesList.filter(p => p.status === 'in_stock').length}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPhoneModal(false)}
                aria-label="داخستن"
                className="p-1.5 text-slate-400 hover:text-white shrink-0 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* فۆرمی زیادکردنی تاکە ئامێرێک بە هەموو وردەکارییەکان و ناونیشانی ڕوون */}
            <div className="flex-1 overflow-y-auto space-y-3 min-h-0">
            <form onSubmit={handleAddImei} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-2.5">
              <span className="font-bold text-sky-400 block">زیادکردنی ئامێری نوێ بە IMEI و تەندروستی پاتری</span>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-slate-400 mb-1">کۆدی IMEI 1 (سەرەکی) *</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={imeiForm.imei_1}
                    onChange={(e) => setImeiForm({ ...imeiForm, imei_1: e.target.value })}
                    placeholder="35..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 font-mono text-left text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-slate-400 mb-1">کۆدی IMEI 2 (ئارەزوومەندانە)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={imeiForm.imei_2}
                    onChange={(e) => setImeiForm({ ...imeiForm, imei_2: e.target.value })}
                    placeholder="35..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 font-mono text-left text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">باری ئامێر</label>
                  <select
                    value={imeiForm.condition}
                    onChange={(e) => setImeiForm({ ...imeiForm, condition: e.target.value as any })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 text-white"
                  >
                    <option value="new">نوێ (New)</option>
                    <option value="used">بەکارهاتوو (Used)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">تەندروستی پاتری (%)</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={imeiForm.battery_health}
                    onChange={(e) => setImeiForm({ ...imeiForm, battery_health: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 font-mono text-emerald-400"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">بیرگە (Storage)</label>
                  <input
                    type="text"
                    value={imeiForm.storage}
                    onChange={(e) => setImeiForm({ ...imeiForm, storage: e.target.value })}
                    placeholder="256GB"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">ڕەنگ (Color)</label>
                  <input
                    type="text"
                    value={imeiForm.color}
                    onChange={(e) => setImeiForm({ ...imeiForm, color: e.target.value })}
                    placeholder="Black, Titanium..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">نرخی کڕین ($)</label>
                  <input
                    type="number"
                    value={imeiForm.cost_price_usd}
                    onChange={(e) => setImeiForm({ ...imeiForm, cost_price_usd: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 font-mono text-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">نرخی فرۆش ($)</label>
                  <input
                    type="number"
                    value={imeiForm.sell_price_usd}
                    onChange={(e) => setImeiForm({ ...imeiForm, sell_price_usd: Number(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 font-mono font-bold text-emerald-400"
                  />
                </div>
                <div className="sm:col-span-2 flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2.5 sm:py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" />
                    <span>تۆمارکردنی ئامێری IMEI</span>
                  </button>
                </div>
              </div>
            </form>

            {/* لیستی ئامێرەکان */}
            <div className="space-y-2">
              {phonesList.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">هیچ ئامێرێک بۆ ئەم مۆبایلە تۆمار نەکراوە.</div>
              ) : (
                phonesList.map((ph) => (
                  <div
                    key={ph.id}
                    className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-slate-200 flex flex-wrap items-center gap-x-2 gap-y-0.5 break-all">
                        <span>IMEI 1: {ph.imei_1}</span>
                        {ph.imei_2 && <span className="text-[10px] text-slate-400">| IMEI 2: {ph.imei_2}</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                        <span>{ph.storage || '—'}</span>
                        <span>•</span>
                        <span>{ph.color || 'بێ ڕەنگ'}</span>
                        <span>•</span>
                        <b>{ph.condition === 'new' ? 'نوێ' : 'بەکارهاتوو'}</b>
                        {ph.battery_health ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-400 font-mono">
                            <BatteryCharging className="w-3 h-3" /> {ph.battery_health}%
                          </span>
                        ) : null}
                        <span className="font-mono text-indigo-300 font-bold">${ph.sell_price_usd}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 shrink-0">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        ph.status === 'in_stock'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {ph.status === 'in_stock' ? 'لە کۆگادایە' : ph.status === 'sold_installment' ? 'فرۆشراوە (قیست)' : 'فرۆشراوە'}
                      </span>
                      {ph.status === 'in_stock' && (
                        <button
                          type="button"
                          onClick={() => handleDeletePhoneImei(ph.id)}
                          className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg"
                          title="سڕینەوە لە کۆگا"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            </div>
          </div>
        </div>
      )}

      {/* مۆداڵی زیادکردنی پۆلێنی نوێ */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm max-h-[90dvh] overflow-y-auto p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <h3 className="text-sm font-black text-white">زیادکردنی پۆلێنی نوێ</h3>
              <button type="button" onClick={() => setShowCategoryModal(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCategory} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">ناوی پۆلێن بە کوردی:</label>
                <input
                  type="text"
                  required
                  value={newCatNameKu}
                  onChange={(e) => setNewCatNameKu(e.target.value)}
                  placeholder="بۆ نموونە: سەماعە، کاتژمێری زیرەک، گڵاس..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">جۆر:</label>
                <select
                  value={newCatType}
                  onChange={(e) => setNewCatType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                >
                  <option value="accessory">ئێکسسوارات و پێداویستی</option>
                  <option value="phone">مۆبایل و تابلێت</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button type="button" onClick={() => setShowCategoryModal(false)} className="px-4 py-1.5 bg-slate-800 text-slate-300 rounded-xl">
                  پاشگەزبوونەوە
                </button>
                <button type="submit" className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold">
                  زیادکردن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
