import React, { useState, useEffect } from 'react';
import { Supplier, Purchase, Product } from '../types';
import { api } from '../api/client';
import {
  Truck,
  Plus,
  Search,
  DollarSign,
  PackagePlus,
  Edit3,
  X,
  Trash2,
} from 'lucide-react';

export const SuppliersView: React.FC = () => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'suppliers' | 'purchases'>('suppliers');
  const [searchQuery, setSearchQuery] = useState('');

  // مۆداڵی زیادکردن/دەستکاری دابینکەر
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supForm, setSupForm] = useState({
    company_name: '',
    contact_person: '',
    phone: '',
    address: '',
    notes: '',
  });

  // مۆداڵی دانەوەی قەرزی دابینکەر
  const [payingSupplier, setPayingSupplier] = useState<Supplier | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payCurrency, setPayCurrency] = useState<'USD' | 'IQD'>('USD');
  const [payNotes, setPayNotes] = useState('');

  // مۆداڵی کڕینی کۆگا لە دابینکەر (Purchase Order)
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [purchaseSupplierId, setPurchaseSupplierId] = useState<string>('');
  const [purchaseInvoiceNo, setPurchaseInvoiceNo] = useState('');
  const [purchasePaidCost, setPurchasePaidCost] = useState<number>(0);
  const [purchaseNotes, setPurchaseNotes] = useState('');
  const [purchaseItems, setPurchaseItems] = useState<{ product_id: number; name: string; quantity: number; unit_cost: number }[]>([]);
  const [selectedProdId, setSelectedProdId] = useState<string>('');

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    try {
      const [supRes, purRes, prodRes] = await Promise.all([
        api.getSuppliers(),
        api.getPurchases(),
        api.getProducts(),
      ]);
      if (supRes.success) setSuppliers(supRes.suppliers || []);
      if (purRes.success) setPurchases(purRes.purchases || []);
      if (prodRes.success) setProducts(prodRes.products || []);
    } catch (err) {
      console.error(err);
    }
  }

  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSupplier) {
        await api.updateSupplier(editingSupplier.id, supForm);
      } else {
        await api.createSupplier(supForm);
      }
      setShowSupplierModal(false);
      setEditingSupplier(null);
      setSupForm({ company_name: '', contact_person: '', phone: '', address: '', notes: '' });
      loadAll();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە پاشەکەوتکردنی دابینکەر');
    }
  };

  const handlePaySupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingSupplier || payAmount <= 0) return;
    try {
      await api.paySupplier(payingSupplier.id, {
        amount: Number(payAmount),
        currency: payCurrency,
        notes: payNotes,
      });
      setPayingSupplier(null);
      setPayAmount(0);
      setPayNotes('');
      loadAll();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە دانەوەی قەرزی دابینکەر');
    }
  };

  const handleAddPurchaseItem = () => {
    if (!selectedProdId) return;
    const prod = products.find((p) => p.id === Number(selectedProdId));
    if (!prod) return;
    setPurchaseItems((prev) => {
      if (prev.some((i) => i.product_id === prod.id)) return prev;
      return [...prev, { product_id: prod.id, name: prod.name, quantity: 1, unit_cost: prod.cost_price_usd || 0 }];
    });
    setSelectedProdId('');
  };

  const totalPurchaseCost = purchaseItems.reduce((sum, it) => sum + it.quantity * it.unit_cost, 0);

  const handleSavePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (purchaseItems.length === 0 || totalPurchaseCost <= 0) {
      alert('تکایە لانیکەم کاڵایەک و نرخی کڕینی دیاری بکە.');
      return;
    }
    try {
      await api.createPurchase({
        supplier_id: purchaseSupplierId ? Number(purchaseSupplierId) : null,
        invoice_no: purchaseInvoiceNo || null,
        total_cost: totalPurchaseCost,
        paid_cost: Number(purchasePaidCost) || 0,
        currency: 'USD',
        items: purchaseItems,
        notes: purchaseNotes || null,
      });
      setShowPurchaseModal(false);
      setPurchaseItems([]);
      setPurchaseSupplierId('');
      setPurchaseInvoiceNo('');
      setPurchasePaidCost(0);
      setPurchaseNotes('');
      loadAll();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە تۆمارکردنی کڕینی کۆگا');
    }
  };

  const totalDebtUsd = suppliers.reduce((s, x) => s + (x.balance_debt_usd || 0), 0);
  const filteredSuppliers = suppliers.filter((s) =>
    searchQuery
      ? s.company_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.phone?.includes(searchQuery) ||
        s.contact_person?.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-950 text-slate-100">
      {/* هێڵی سەرەوە */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">دابینکەران و پسوولەی کڕینی کۆگا</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            بەڕێوەبردنی کۆمپانیا و تۆپفرۆشەکان، حسابی قەرزی سەر دوکان، و زیادکردنی عەدەدی کۆگا بە پسوولەی کڕین
          </p>
        </div>

        <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPurchaseItems([]);
              setPurchasePaidCost(0);
              setShowPurchaseModal(true);
            }}
            className="px-3 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-emerald-600/20 whitespace-nowrap"
          >
            <PackagePlus className="w-4 h-4 shrink-0" />
            <span>کڕینی کۆگا</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingSupplier(null);
              setSupForm({ company_name: '', contact_person: '', phone: '', address: '', notes: '' });
              setShowSupplierModal(true);
            }}
            className="px-3 py-2.5 sm:py-2 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>دابینکەری نوێ</span>
          </button>
        </div>
      </div>

      {/* کارت و تابی ناوخۆیی */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl text-xs font-bold w-full sm:w-fit">
          <button
            type="button"
            onClick={() => setActiveSubTab('suppliers')}
            className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors text-center ${
              activeSubTab === 'suppliers' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            دابینکەران ({suppliers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('purchases')}
            className={`px-3 py-2 sm:py-1.5 rounded-lg transition-colors text-center ${
              activeSubTab === 'purchases' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            پسوولەی کڕین ({purchases.length})
          </button>
        </div>

        <div className="bg-slate-900 border border-slate-800 px-4 py-2.5 sm:py-2 rounded-xl flex items-center justify-between sm:justify-start gap-2 text-xs">
          <span className="text-slate-400">کۆی قەرزی سەر دوکان:</span>
          <span className="font-mono font-black text-rose-400 text-sm ltr-num">${totalDebtUsd.toLocaleString()}</span>
        </div>
      </div>

      {activeSubTab === 'suppliers' ? (
        <>
          <div className="relative max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="گەڕان بە ناوی کۆمپانیا، بەرپرس یان مۆبایل..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 sm:py-2 pl-9 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3 sm:top-2.5" />
          </div>

          {/* کارتی مۆبایلی دابینکەران */}
          <div className="md:hidden space-y-2.5">
            {filteredSuppliers.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                هیچ دابینکەرێک تۆمار نەکراوە.
              </div>
            ) : (
              filteredSuppliers.map((sup) => (
                <div key={sup.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-white text-sm truncate">{sup.company_name}</div>
                      {sup.contact_person && <div className="text-[11px] text-slate-400">بەرپرس: {sup.contact_person}</div>}
                      <div className="font-mono text-slate-300 text-[11px] mt-0.5 ltr-num">{sup.phone || '—'}</div>
                    </div>
                    <div className="text-left shrink-0">
                      <span className="text-[10px] text-slate-400 block">قەرزی سەرمان</span>
                      <span className="font-mono font-black text-rose-400 text-sm ltr-num">
                        ${(sup.balance_debt_usd || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {sup.balance_debt_usd > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayingSupplier(sup);
                          setPayAmount(sup.balance_debt_usd);
                          setPayCurrency('USD');
                          setPayNotes('');
                        }}
                        className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center justify-center gap-1"
                      >
                        <DollarSign className="w-3.5 h-3.5" />
                        <span>دانەوەی قەرز</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSupplier(sup);
                        setSupForm({
                          company_name: sup.company_name,
                          contact_person: sup.contact_person || '',
                          phone: sup.phone || '',
                          address: sup.address || '',
                          notes: sup.notes || '',
                        });
                        setShowSupplierModal(true);
                      }}
                      className={`${sup.balance_debt_usd > 0 ? 'px-3.5' : 'flex-1'} py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-bold flex items-center justify-center gap-1.5`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>دەستکاری</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
                  <tr>
                    <th className="p-3.5">ناوی کۆمپانیا / دابینکەر</th>
                    <th className="p-3.5">کەسی بەرپرس</th>
                    <th className="p-3.5">مۆبایل و ناونیشان</th>
                    <th className="p-3.5 text-left text-rose-400">قەرزی سەرمان ($)</th>
                    <th className="p-3.5 text-center">کردارەکان</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredSuppliers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-slate-500">
                        هیچ دابینکەرێک تۆمار نەکراوە.
                      </td>
                    </tr>
                  ) : (
                    filteredSuppliers.map((sup) => (
                      <tr key={sup.id} className="hover:bg-slate-850/60 transition-colors">
                        <td className="p-3.5 font-bold text-slate-200">{sup.company_name}</td>
                        <td className="p-3.5 text-slate-300">{sup.contact_person || '—'}</td>
                        <td className="p-3.5">
                          <div className="font-mono text-slate-300">{sup.phone || '—'}</div>
                          {sup.address && <div className="text-[10px] text-slate-500">{sup.address}</div>}
                        </td>
                        <td className="p-3.5 text-left font-mono font-black text-rose-400 text-sm">
                          ${(sup.balance_debt_usd || 0).toLocaleString()}
                        </td>
                        <td className="p-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {sup.balance_debt_usd > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayingSupplier(sup);
                                  setPayAmount(sup.balance_debt_usd);
                                  setPayCurrency('USD');
                                  setPayNotes('');
                                }}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-[11px] flex items-center gap-1"
                              >
                                <DollarSign className="w-3 h-3" />
                                <span>دانەوەی قەرز</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSupplier(sup);
                                setSupForm({
                                  company_name: sup.company_name,
                                  contact_person: sup.contact_person || '',
                                  phone: sup.phone || '',
                                  address: sup.address || '',
                                  notes: sup.notes || '',
                                });
                                setShowSupplierModal(true);
                              }}
                              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
                              title="دەستکاری"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* کارتی مۆبایلی پسوولەکانی کڕین */}
          <div className="md:hidden space-y-2.5">
            {purchases.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                هیچ پسوولەیەکی کڕین تۆمار نەکراوە.
              </div>
            ) : (
              purchases.map((p) => (
                <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-indigo-400 font-bold">{p.invoice_no || `PO-${p.id}`}</span>
                      <div className="font-bold text-white text-sm mt-0.5">{p.supplier_name || 'کڕینی گشتی'}</div>
                    </div>
                    <div className="text-left text-[10px] text-slate-400">
                      <div className="font-mono ltr-num">{p.purchase_date?.slice(0, 16)}</div>
                      <div>{p.cashier_name || 'ئەدمین'}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 bg-slate-950/70 border border-slate-800/80 rounded-xl p-2 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 block">کۆی تێچوو</span>
                      <span className="font-mono font-bold text-white ltr-num">${p.total_cost}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">دراو</span>
                      <span className="font-mono text-emerald-400 ltr-num">${p.paid_cost}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">قەرزی ماوە</span>
                      <span className="font-mono font-bold text-rose-400 ltr-num">${p.remaining_debt}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
                  <tr>
                    <th className="p-3.5">ژمارەی پسوولە</th>
                    <th className="p-3.5">کۆمپانیا / دابینکەر</th>
                    <th className="p-3.5 text-left">کۆی تێچوو</th>
                    <th className="p-3.5 text-left text-emerald-400">دراو</th>
                    <th className="p-3.5 text-left text-rose-400">قەرزی ماوە</th>
                    <th className="p-3.5">بەروار و تۆمارکار</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-slate-500">
                        هیچ پسوولەیەکی کڕین تۆمار نەکراوە.
                      </td>
                    </tr>
                  ) : (
                    purchases.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-850/60 transition-colors">
                        <td className="p-3.5 font-mono text-indigo-400 font-bold">
                          {p.invoice_no || `PO-${p.id}`}
                        </td>
                        <td className="p-3.5 font-bold text-slate-200">{p.supplier_name || 'کڕینی گشتی'}</td>
                        <td className="p-3.5 text-left font-mono font-bold text-white">${p.total_cost}</td>
                        <td className="p-3.5 text-left font-mono text-emerald-400">${p.paid_cost}</td>
                        <td className="p-3.5 text-left font-mono text-rose-400 font-bold">${p.remaining_debt}</td>
                        <td className="p-3.5">
                          <div className="font-mono text-slate-300">{p.purchase_date?.slice(0, 16)}</div>
                          <div className="text-[10px] text-slate-500">{p.cashier_name || 'ئەدمین'}</div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* مۆداڵی دابینکەر */}
      {showSupplierModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <h3 className="text-sm font-black text-white">
                {editingSupplier ? 'دەستکاریکردنی دابینکەر' : 'زیادکردنی دابینکەری نوێ'}
              </h3>
              <button type="button" onClick={() => setShowSupplierModal(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSupplier} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">ناوی کۆمپانیا / تۆپفرۆش:</label>
                <input
                  type="text"
                  required
                  value={supForm.company_name}
                  onChange={(e) => setSupForm({ ...supForm, company_name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">کەسی بەرپرس:</label>
                <input
                  type="text"
                  value={supForm.contact_person}
                  onChange={(e) => setSupForm({ ...supForm, contact_person: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">ژمارە مۆبایل:</label>
                <input
                  type="text"
                  value={supForm.phone}
                  onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">ناونیشان:</label>
                <input
                  type="text"
                  value={supForm.address}
                  onChange={(e) => setSupForm({ ...supForm, address: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button type="button" onClick={() => setShowSupplierModal(false)} className="px-4 py-2.5 bg-slate-800 text-slate-300 rounded-xl">
                  پاشگەزبوونەوە
                </button>
                <button type="submit" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold">
                  پاشەکەوتکردن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* مۆداڵی دانەوەی قەرزی دابینکەر */}
      {payingSupplier && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-sm p-4 sm:p-5 shadow-2xl">
            <h3 className="text-sm font-black text-white mb-1">دانەوەی قەرزی ({payingSupplier.company_name})</h3>
            <p className="text-xs text-slate-400 mb-4">قەرزی ئێستا: ${payingSupplier.balance_debt_usd}</p>
            <form onSubmit={handlePaySupplier} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">بڕی پارەی دراو ($ USD):</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 font-mono text-base font-bold text-emerald-400"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">تێبینی:</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button type="button" onClick={() => setPayingSupplier(null)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl">
                  پاشگەزبوونەوە
                </button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold">
                  تۆمارکردن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* مۆداڵی کڕینی کۆگا */}
      {showPurchaseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl p-4 sm:p-5 shadow-2xl max-h-[90dvh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <h3 className="text-sm font-black text-white">تۆمارکردنی پسوولەی کڕینی کۆگا (Restock)</h3>
              <button type="button" onClick={() => setShowPurchaseModal(false)} className="p-1.5 text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePurchase} className="space-y-3 text-xs flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">دابینکەر / کۆمپانیا:</label>
                  <select
                    value={purchaseSupplierId}
                    onChange={(e) => setPurchaseSupplierId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="">کڕینی گشتی (بێ کۆمپانیا)</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>{s.company_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">ژمارەی پسوولەی کۆمپانیا:</label>
                  <input
                    type="text"
                    value={purchaseInvoiceNo}
                    onChange={(e) => setPurchaseInvoiceNo(e.target.value)}
                    placeholder="بۆ نموونە: SUP-1042"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={selectedProdId}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="">کاڵایەک هەڵبژێرە بۆ زیادکردن بۆ پسوولەی کڕین...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} (کۆگای ئێستا: {p.stock_quantity})</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddPurchaseItem}
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shrink-0"
                >
                  زیادکردن
                </button>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {purchaseItems.map((it, idx) => (
                  <div key={it.product_id} className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-bold text-slate-200 flex-1">{it.name}</span>
                    <div className="flex items-center justify-between sm:justify-end gap-2">
                      <div className="flex items-center gap-1.5">
                        <label className="text-slate-400">عەدەد:</label>
                        <input
                          type="number"
                          min={1}
                          value={it.quantity}
                          onChange={(e) => {
                            const v = Math.max(1, Number(e.target.value));
                            setPurchaseItems((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: v } : x)));
                          }}
                          className="w-16 bg-slate-900 border border-slate-700 rounded p-1.5 text-center font-mono text-white"
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <label className="text-slate-400">کڕین ($):</label>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          value={it.unit_cost}
                          onChange={(e) => {
                            const v = Math.max(0, Number(e.target.value));
                            setPurchaseItems((prev) => prev.map((x, i) => (i === idx ? { ...x, unit_cost: v } : x)));
                          }}
                          className="w-20 bg-slate-900 border border-slate-700 rounded p-1.5 text-center font-mono text-emerald-400"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setPurchaseItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-950 border border-slate-800 rounded-xl">
                <div>
                  <span className="text-slate-400 block">کۆی تێچوو:</span>
                  <span className="text-base font-black font-mono text-white">${totalPurchaseCost}</span>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">بڕی دراو بە کاش ($):</label>
                  <input
                    type="number"
                    min={0}
                    value={purchasePaidCost}
                    onChange={(e) => setPurchasePaidCost(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 font-mono font-bold text-emerald-400"
                  />
                </div>
                <div>
                  <span className="text-slate-400 block">قەرزی ماوە بۆ کۆمپانیا:</span>
                  <span className="text-base font-black font-mono text-rose-400">
                    ${Math.max(0, totalPurchaseCost - purchasePaidCost)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button type="button" onClick={() => setShowPurchaseModal(false)} className="px-4 py-2.5 bg-slate-800 text-slate-300 rounded-xl">
                  پاشگەزبوونەوە
                </button>
                <button type="submit" className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold">
                  تۆمارکردن و زیادکردنی کۆگا
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
