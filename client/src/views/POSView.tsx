import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Product, CartItem, Customer, Category } from '../types';
import { api } from '../api/client';
import {
  Barcode,
  Search,
  Trash2,
  Plus,
  Minus,
  Package,
  UserPlus,
  Printer,
  CreditCard,
  Banknote,
  CalendarCheck,
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronUp,
  ShoppingCart,
} from 'lucide-react';

interface POSViewProps {
  onSaleComplete: (saleData: any) => void;
  onNavigateTab: (type: any, title?: string) => void;
  pendingScannedItem?: { item: any; type: 'phone' | 'accessory' } | null;
  onConsumedScannedItem?: () => void;
  settingsVersion?: number;
}

function addMonthsClamped(baseDateStr: string, monthsToAdd: number): string {
  const parts = baseDateStr.split('-').map(Number);
  const y = parts[0] || new Date().getFullYear();
  const m = (parts[1] || new Date().getMonth() + 1) - 1;
  const d = parts[2] || new Date().getDate();
  const totalM = m + monthsToAdd;
  const ty = y + Math.floor(totalM / 12);
  const tm = totalM % 12;
  const maxD = new Date(ty, tm + 1, 0).getDate();
  const cd = Math.min(d, maxD);
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(cd).padStart(2, '0')}`;
}

function addDaysToToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getFirstOfNextMonth(): string {
  const d = new Date();
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`;
}

export const POSView: React.FC<POSViewProps> = ({
  onSaleComplete,
  pendingScannedItem,
  onConsumedScannedItem,
  settingsVersion = 0,
}) => {
  // داتا
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [exchangeRate, setExchangeRate] = useState<number>(153000);

  // فلتەرەکان و تابی مۆبایل
  const [mobilePane, setMobilePane] = useState<'catalog' | 'cart'>('catalog');
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');

  // سەبەتەی کڕین (Cart)
  const [cart, setCart] = useState<CartItem[]>([]);
  const [saleType, setSaleType] = useState<'cash' | 'debt' | 'installment'>('cash');
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | ''>('');
  const [discount, setDiscount] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);

  // تایبەت بە قیستی ورد (Precision Installment Controls)
  const [hasDownPayment, setHasDownPayment] = useState<boolean>(true);
  const [installmentMode, setInstallmentMode] = useState<'by_monthly_amount' | 'by_months'>('by_monthly_amount');
  const [installmentMonths, setInstallmentMonths] = useState<number>(6);
  const [fixedMonthlyAmount, setFixedMonthlyAmount] = useState<number>(100);
  const [installmentCustomPrice, setInstallmentCustomPrice] = useState<number>(0);
  const [firstDueDate, setFirstDueDate] = useState<string>(() => addMonthsClamped(getTodayStr(), 1));
  const [showSchedulePreview, setShowSchedulePreview] = useState<boolean>(false);

  // تایبەت بە قەرز (Debt Due Date)
  const [debtDueDate, setDebtDueDate] = useState<string>(() => addDaysToToday(15));

  // مۆداڵی زیادکردنی کڕیاری خێرا
  const [showAddCustomerModal, setShowAddCustomerModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newGuarantorName, setNewGuarantorName] = useState('');
  const [newGuarantorPhone, setNewGuarantorPhone] = useState('');

  // مۆداڵی هەڵبژاردنی IMEI بۆ مۆبایل
  const [selectedProductForImei, setSelectedProductForImei] = useState<any>(null);
  const [availablePhones, setAvailablePhones] = useState<any[]>([]);
  const [showImeiModal, setShowImeiModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const showTempError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 3500);
  };

  useEffect(() => {
    loadInitialData();
  }, [settingsVersion]);

  async function loadInitialData() {
    try {
      const [catsRes, prodsRes, custsRes, settingsRes] = await Promise.all([
        api.getCategories(),
        api.getProducts(),
        api.getCustomers(),
        api.getSettings(),
      ]);

      if (catsRes.success) setCategories(catsRes.categories);
      if (prodsRes.success) setProducts(prodsRes.products);
      if (custsRes.success) setCustomers(custsRes.customers);
      if (settingsRes.success && settingsRes.settings?.exchange_rate) {
        setExchangeRate(Number(settingsRes.settings.exchange_rate));
      }
    } catch (err) {
      console.error('Failed to load POS data', err);
    }
  }

  // وەرگرتنی کاڵای سکانکراو لە مۆداڵی F2
  useEffect(() => {
    if (!pendingScannedItem) return;
    const { item, type } = pendingScannedItem;
    if (type === 'phone') {
      addToCartDirect({
        product_id: item.product_id,
        phone_item_id: item.id,
        item_name: `${item.product_name} (${item.storage || ''} ${item.color || ''})`.trim(),
        brand: item.brand,
        imei: item.imei_1,
        quantity: 1,
        unit_price: item.sell_price_usd,
        unit_cost: item.cost_price_usd,
        type: 'phone',
      });
    } else {
      addToCartDirect({
        product_id: item.id,
        item_name: item.name,
        brand: item.brand,
        quantity: 1,
        unit_price: item.sell_price_usd,
        unit_cost: item.cost_price_usd,
        type: 'accessory',
      });
    }
    onConsumedScannedItem?.();
  }, [pendingScannedItem]);

  // هەژمارکردنی پارەکان
  const subtotal = cart.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const finalTotal =
    saleType === 'installment'
      ? Math.max(0, (installmentCustomPrice > 0 ? installmentCustomPrice : subtotal) - discount)
      : Math.max(0, subtotal - discount);

  const effectiveDownPayment = saleType === 'installment' && !hasDownPayment ? 0 : Math.max(0, Number(paidAmount) || 0);
  const remainingDue = Math.max(0, Math.round((finalTotal - effectiveDownPayment) * 100) / 100);
  const changeDue = saleType === 'cash' ? Math.max(0, (Number(paidAmount) || 0) - finalTotal) : 0;

  // پێشبینیی وردی خشتەی مانگەکان لە کاتی ڕاستەوخۆدا
  const installmentSchedulePreview = useMemo(() => {
    if (saleType !== 'installment' || remainingDue <= 0) return [];
    const items: { month: number; due_date: string; amount: number }[] = [];
    const startBase = firstDueDate || addMonthsClamped(getTodayStr(), 1);

    if (installmentMode === 'by_monthly_amount') {
      const monthly = Math.max(1, Number(fixedMonthlyAmount) || 1);
      let left = remainingDue;
      let idx = 0;
      while (left > 0.009 && idx < 60) {
        const chunk = left > monthly ? monthly : Math.round(left * 100) / 100;
        items.push({
          month: idx + 1,
          due_date: addMonthsClamped(startBase, idx),
          amount: chunk,
        });
        left = Math.round((left - chunk) * 100) / 100;
        idx++;
      }
      if (left > 0.009 && items.length > 0) {
        items[items.length - 1].amount = Math.round((items[items.length - 1].amount + left) * 100) / 100;
      }
    } else {
      const mCount = Math.max(1, Math.min(60, Number(installmentMonths) || 1));
      const base = Math.floor(remainingDue / mCount);
      let allocated = 0;
      for (let i = 0; i < mCount; i++) {
        const amt =
          i === mCount - 1
            ? Math.round((remainingDue - allocated) * 100) / 100
            : base;
        allocated = Math.round((allocated + amt) * 100) / 100;
        items.push({
          month: i + 1,
          due_date: addMonthsClamped(startBase, i),
          amount: amt,
        });
      }
    }
    return items;
  }, [saleType, remainingDue, installmentMode, fixedMonthlyAmount, installmentMonths, firstDueDate]);

  useEffect(() => {
    if (saleType === 'cash') {
      setPaidAmount(finalTotal);
    } else if (saleType === 'installment' && subtotal > 0 && installmentCustomPrice === 0) {
      const suggested = Math.round(subtotal * 1.2);
      setInstallmentCustomPrice(suggested);
      setPaidAmount(hasDownPayment ? Math.round(suggested * 0.2) : 0);
    } else if (subtotal === 0) {
      setInstallmentCustomPrice(0);
      setPaidAmount(0);
    }
  }, [subtotal, discount]);

  const handleSaleTypeChange = (nextType: 'cash' | 'debt' | 'installment') => {
    setSaleType(nextType);
    if (nextType === 'cash') {
      setInstallmentCustomPrice(0);
      setPaidAmount(Math.max(0, subtotal - discount));
    } else if (nextType === 'debt') {
      setInstallmentCustomPrice(0);
      setPaidAmount(0);
      setDebtDueDate(addDaysToToday(15));
    } else if (nextType === 'installment') {
      const suggested = subtotal > 0 ? Math.round(subtotal * 1.2) : 0;
      setInstallmentCustomPrice(suggested);
      setHasDownPayment(true);
      setPaidAmount(Math.round(suggested * 0.2));
      setFirstDueDate(addMonthsClamped(getTodayStr(), 1));
    }
  };

  const handleBarcodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;

    try {
      const res = await api.scanCode(code);
      if (res.success) {
        if (res.item_type === 'phone') {
          addToCartDirect({
            product_id: res.item.product_id,
            phone_item_id: res.item.id,
            item_name: `${res.item.product_name} (${res.item.storage || ''} ${res.item.color || ''})`.trim(),
            brand: res.item.brand,
            imei: res.item.imei_1,
            quantity: 1,
            unit_price: res.item.sell_price_usd,
            unit_cost: res.item.cost_price_usd,
            type: 'phone',
          });
        } else {
          addToCartDirect({
            product_id: res.item.id,
            item_name: res.item.name,
            brand: res.item.brand,
            quantity: 1,
            unit_price: res.item.sell_price_usd,
            unit_cost: res.item.cost_price_usd,
            type: 'accessory',
          });
        }
        setBarcodeInput('');
      }
    } catch (err: any) {
      showTempError(err.message || 'کاڵاکە بەم بارکۆدە نەدۆزرایەوە.');
    }
  };

  const handleProductClick = async (product: Product) => {
    if (product.type === 'phone') {
      try {
        const res = await api.getProduct(product.id);
        if (res.success && res.phones) {
          const available = res.phones.filter(
            (p: any) => p.status === 'in_stock' && !cart.some((c) => c.imei === p.imei_1)
          );
          if (available.length === 0) {
            showTempError('هیچ ئامێرێکی تری بەردەستی ئەم مۆبایلە لە کۆگادا نەماوە.');
            return;
          }
          if (available.length === 1) {
            const p = available[0];
            addToCartDirect({
              product_id: product.id,
              phone_item_id: p.id,
              item_name: `${product.name} (${p.storage || ''} ${p.color || ''})`.trim(),
              brand: product.brand,
              imei: p.imei_1,
              quantity: 1,
              unit_price: p.sell_price_usd || product.sell_price_usd,
              unit_cost: p.cost_price_usd || product.cost_price_usd,
              type: 'phone',
            });
          } else {
            setSelectedProductForImei(product);
            setAvailablePhones(available);
            setShowImeiModal(true);
          }
        }
      } catch (err) {
        console.error(err);
      }
    } else {
      addToCartDirect({
        product_id: product.id,
        item_name: product.name,
        brand: product.brand,
        quantity: 1,
        unit_price: product.sell_price_usd,
        unit_cost: product.cost_price_usd,
        type: 'accessory',
      });
    }
  };

  const addToCartDirect = (item: CartItem) => {
    const prod = products.find((p) => p.id === item.product_id);
    setCart((prev) => {
      if (item.type === 'phone' && item.imei) {
        if (prev.some((i) => i.imei === item.imei)) {
          showTempError('ئەم ئامێرە بەم کۆدی IMEI پێشتر خراوەتە سەبەتە.');
          return prev;
        }
        return [...prev, item];
      }

      const existingIndex = prev.findIndex((i) => i.product_id === item.product_id && i.type === 'accessory');
      if (existingIndex > -1) {
        const nextQty = prev[existingIndex].quantity + 1;
        if (prod && nextQty > prod.stock_quantity) {
          showTempError(`عەدەدی بەردەست لە کۆگا تەنها (${prod.stock_quantity}) دانەیە.`);
          return prev;
        }
        return prev.map((it, i) => (i === existingIndex ? { ...it, quantity: nextQty } : it));
      }

      if (prod && prod.stock_quantity <= 0) {
        showTempError('ئەم کاڵایە لە کۆگادا نەماوە.');
        return prev;
      }
      return [...prev, item];
    });
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart((prev) => {
      const item = prev[index];
      if (!item || item.type === 'phone') return prev;
      const nextQty = item.quantity + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== index);

      const prod = products.find((p) => p.id === item.product_id);
      if (delta > 0 && prod && nextQty > prod.stock_quantity) {
        showTempError(`زیاتر لە عەدەدی کۆگا (${prod.stock_quantity} دانە) ناتوانرێت زیاد بکرێت.`);
        return prev;
      }
      return prev.map((it, i) => (i === index ? { ...it, quantity: nextQty } : it));
    });
  };

  const updateUnitPrice = (index: number, newPrice: number) => {
    setCart((prev) =>
      prev.map((it, i) => (i === index ? { ...it, unit_price: Math.max(0, newPrice) } : it))
    );
  };

  const removeFromCart = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleQuickAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName || !newCustPhone) return;

    try {
      const res = await api.createCustomer({
        full_name: newCustName,
        phone: newCustPhone,
        guarantor_name: newGuarantorName || null,
        guarantor_phone: newGuarantorPhone || null,
      });

      if (res.success) {
        const newCust = {
          id: res.customerId,
          full_name: newCustName,
          phone: newCustPhone,
          guarantor_name: newGuarantorName,
          guarantor_phone: newGuarantorPhone,
        };
        setCustomers((prev) => [newCust, ...prev]);
        setSelectedCustomerId(res.customerId);
        setShowAddCustomerModal(false);
        setNewCustName('');
        setNewCustPhone('');
        setNewGuarantorName('');
        setNewGuarantorPhone('');
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە زیادکردنی کڕیار');
    }
  };

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      showTempError('تکایە سەرەتا کاڵا زیاد بکە بۆ سەبەتەی فرۆشتن.');
      return;
    }

    if ((saleType === 'debt' || saleType === 'installment') && !selectedCustomerId) {
      showTempError('بۆ فرۆشتن بە قیست یان قەرز، دەبێت کڕیار دیاری بکەیت.');
      return;
    }

    if (saleType === 'installment' && installmentMode === 'by_monthly_amount' && (!fixedMonthlyAmount || fixedMonthlyAmount <= 0)) {
      showTempError('تکایە بڕی مانگانەی قیست بە دروستی دیاری بکە.');
      return;
    }

    const effectivePaid =
      saleType === 'cash'
        ? Math.min(Number(paidAmount) || 0, finalTotal)
        : saleType === 'installment'
        ? effectiveDownPayment
        : Math.min(Number(paidAmount) || 0, finalTotal);

    setLoading(true);
    try {
      const payload: any = {
        customer_id: selectedCustomerId ? Number(selectedCustomerId) : null,
        sale_type: saleType,
        currency: 'USD',
        exchange_rate: exchangeRate,
        items: cart,
        discount: Number(discount) || 0,
        paid_amount: effectivePaid,
        debt_due_date: saleType === 'debt' ? debtDueDate || null : null,
        notes:
          saleType === 'installment'
            ? `قیست (${installmentSchedulePreview.length} مانگ • ${hasDownPayment && effectivePaid > 0 ? `پێشەکی $${effectivePaid}` : 'بێ پێشەکی'})`
            : saleType === 'debt' && debtDueDate
            ? `وادەی دانەوەی قەرز: ${debtDueDate}`
            : null,
      };

      if (saleType === 'installment') {
        payload.installment_data = {
          cash_price: subtotal,
          installment_price: finalTotal,
          down_payment: effectivePaid,
          calculation_mode: installmentMode,
          months_count: installmentMode === 'by_months' ? installmentMonths : installmentSchedulePreview.length,
          monthly_payment: installmentMode === 'by_monthly_amount' ? Number(fixedMonthlyAmount) : 0,
          first_due_date: firstDueDate,
          start_date: getTodayStr(),
        };
      }

      const res = await api.createSale(payload);
      if (res.success) {
        const fullSaleRes = await api.getSale(res.sale_id);
        if (fullSaleRes.success) {
          onSaleComplete(fullSaleRes);
        }

        setCart([]);
        setSelectedCustomerId('');
        setDiscount(0);
        setPaidAmount(0);
        setInstallmentCustomPrice(0);
        setShowSchedulePreview(false);
        setSaleType('cash');
        setMobilePane('catalog');
        loadInitialData();
      }
    } catch (err: any) {
      showTempError(err.message || 'هەڵە لە ئەنجامدانی فرۆشتن.');
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesCat = selectedCatId ? p.category_id === selectedCatId : true;
    const matchesSearch = searchQuery
      ? p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.brand?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode?.includes(searchQuery)
      : true;
    return matchesCat && matchesSearch;
  });

  const installmentProfit = Math.max(0, Math.round((finalTotal - subtotal) * 100) / 100);

  const totalCartItemsCount = cart.reduce((s, it) => s + it.quantity, 0);

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden bg-slate-950 text-slate-100">
      {/* تابی گۆڕینی خێرای مۆبایل: کەتەلۆگی کاڵاکان vs سەبەتە و پارەدان */}
      <div className="lg:hidden p-2 bg-slate-900 border-b border-slate-800 grid grid-cols-2 gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => setMobilePane('catalog')}
          className={`py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors ${
            mobilePane === 'catalog'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-slate-950 text-slate-400 border border-slate-800'
          }`}
        >
          <Package className="w-4 h-4 shrink-0" />
          <span>کاڵاکان ({filteredProducts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('cart')}
          className={`py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-colors ${
            mobilePane === 'cart'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'bg-slate-950 text-slate-400 border border-slate-800'
          }`}
        >
          <ShoppingCart className="w-4 h-4 shrink-0" />
          <span>سەبەتە ({totalCartItemsCount})</span>
          {finalTotal > 0 && (
            <span className="font-mono text-[11px] bg-black/25 px-1.5 py-0.5 rounded ltr-num">
              ${finalTotal}
            </span>
          )}
        </button>
      </div>

      {/* بەشی ڕاست (کەتەلۆگ و گەڕان و پۆلێنەکان) */}
      <div
        className={`flex-1 flex-col border-l border-slate-800/80 overflow-hidden min-h-0 ${
          mobilePane === 'catalog' ? 'flex' : 'hidden lg:flex'
        }`}
      >
        <div className="p-2.5 sm:p-3 bg-slate-900 border-b border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
          <form onSubmit={handleBarcodeSubmit} className="relative flex-1 sm:max-w-sm">
            <input
              ref={barcodeInputRef}
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="سکانکردنی بارکۆد یان IMEI..."
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 sm:py-2 pl-9 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-sans"
            />
            <Barcode className="w-4 h-4 text-sky-400 absolute left-3 top-3 sm:top-2.5" />
          </form>

          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="گەڕان بە ناوی مۆبایل یان کەلوپەل..."
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 sm:py-2 pl-9 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3 sm:top-2.5" />
          </div>
        </div>

        {errorMsg && (
          <div className="px-4 py-2 bg-rose-500/20 border-b border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="p-2.5 bg-slate-900/60 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setSelectedCatId(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCatId === null
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
            }`}
          >
            هەموو کاڵاکان
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCatId(c.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCatId === c.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
              }`}
            >
              {c.name_ku}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 content-start">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full py-16 text-center text-slate-500 text-xs">
              هیچ کاڵایەک لە کۆگادا نییە. لە بەشی «کاڵاکان و کۆگا» کاڵا و مۆبایلەکانت زیاد بکە.
            </div>
          ) : (
            filteredProducts.map((p) => {
              const isOutOfStock = p.stock_quantity <= 0;
              const isPhone = p.type === 'phone';
              return (
                <div
                  key={p.id}
                  onClick={() => !isOutOfStock && handleProductClick(p)}
                  className={`group relative bg-slate-900 border border-slate-800 rounded-2xl p-3 flex flex-col justify-between transition-all duration-150 ${
                    isOutOfStock
                      ? 'opacity-40 cursor-not-allowed'
                      : 'cursor-pointer hover:border-indigo-500/60 hover:shadow-lg hover:shadow-indigo-500/10 active:scale-[0.98]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <span className="text-[10px] font-bold text-slate-400 truncate">
                        {p.brand || 'روئیا'}
                      </span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          isPhone ? 'bg-sky-500/15 text-sky-400' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {isPhone ? 'مۆبایل' : 'ئێکسسوارات'}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-100 line-clamp-2 leading-tight group-hover:text-indigo-300 transition-colors">
                      {p.name}
                    </h4>
                    {p.model && (
                      <span className="text-[10px] text-slate-500 block mt-0.5">{p.model}</span>
                    )}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-end justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-sm font-black text-emerald-400 font-mono ltr-num">${p.sell_price_usd}</div>
                      <div className="text-[10px] text-slate-500 font-mono ltr-num whitespace-nowrap">
                        {Math.round(p.sell_price_usd * (exchangeRate / 100)).toLocaleString()} د.ع
                      </div>
                    </div>

                    <div className="text-left shrink-0">
                      <span
                        className={`inline-block whitespace-nowrap text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          isOutOfStock
                            ? 'bg-rose-500/20 text-rose-400'
                            : p.stock_quantity <= p.min_stock_alert
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {isOutOfStock ? 'نەماوە' : `${p.stock_quantity} دانە`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* شریتی خێرای چوونە سەر سەبەتە لە مۆبایل کاتێک کاڵا زیادکراوە */}
        {cart.length > 0 && (
          <div className="lg:hidden p-2.5 bg-slate-900 border-t border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setMobilePane('cart')}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs font-black flex items-center justify-between shadow-lg"
            >
              <span>تەواوکردنی فرۆشتن ({totalCartItemsCount} کاڵا)</span>
              <span className="font-mono ltr-num">${finalTotal} ←</span>
            </button>
          </div>
        )}
      </div>

      {/* بەشی چەپ (سەبەتەی فرۆشتن و دارایی) */}
      <div
        className={`w-full lg:w-[390px] xl:w-[430px] flex-1 lg:flex-none bg-slate-900 flex-col shrink-0 shadow-xl overflow-hidden min-h-0 ${
          mobilePane === 'cart' ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {/* هەڵبژاردنی جۆری فرۆش */}
        <div className="p-3 border-b border-slate-800 bg-slate-850 shrink-0">
          <div className="grid grid-cols-3 gap-1.5 bg-slate-950 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => handleSaleTypeChange('cash')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                saleType === 'cash'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Banknote className="w-3.5 h-3.5 shrink-0" />
              <span>کاش</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaleTypeChange('debt')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                saleType === 'debt'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span>قەرز</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaleTypeChange('installment')}
              className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                saleType === 'installment'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CalendarCheck className="w-3.5 h-3.5 shrink-0" />
              <span>قیست</span>
            </button>
          </div>

          <div className="mt-2.5 flex items-center gap-1.5">
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(Number(e.target.value) || '')}
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">
                {saleType === 'cash' ? 'کڕیاری کاش (ئارەزوومەندانە)...' : 'هەڵبژاردنی کڕیار (پێویستە)...'}
              </option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} ({c.phone}) {c.guarantor_name ? `| کەفیل: ${c.guarantor_name}` : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAddCustomerModal(true)}
              className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-medium transition-colors"
              title="زیادکردنی کڕیاری نوێ"
            >
              <UserPlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ناوەڕۆکی سکرۆڵکراو: لیستی کاڵاکان + ڕێکخستنی وردی قیست/قەرز */}
        <div className="flex-1 overflow-y-auto min-h-0 p-3 space-y-2.5">
          {cart.length === 0 ? (
            <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-slate-500 text-center py-8">
              <Package className="w-9 h-9 mb-2 opacity-30" />
              <p className="text-xs">سەبەتەی فرۆشتن بەتاڵە.</p>
              <p className="text-[11px] text-slate-600 mt-0.5">کاڵایەک سکان بکە یان لە کەتەلۆگ هەڵیبژێرە.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {cart.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs gap-2"
                >
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-slate-200 truncate">{item.item_name}</div>
                    {item.imei && (
                      <div className="text-[10px] text-sky-400 font-mono mt-0.5 ltr-num">
                        IMEI: {item.imei}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[10px] text-slate-400">نرخ ($):</span>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={item.unit_price}
                        onChange={(e) => updateUnitPrice(idx, Number(e.target.value))}
                        className="w-16 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-400 text-center focus:outline-none focus:border-indigo-500"
                      />
                      <span className="text-[11px] text-slate-400">
                        × {item.quantity} = <b className="text-white font-mono ltr-num">${item.unit_price * item.quantity}</b>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.type === 'accessory' && (
                      <div className="flex items-center bg-slate-800 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(idx, -1)}
                          className="p-1.5 text-slate-400 hover:text-white"
                          aria-label="کەمکردنەوە"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-1.5 font-bold text-white text-xs">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(idx, 1)}
                          className="p-1.5 text-slate-400 hover:text-white"
                          aria-label="زیادکردن"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => removeFromCart(idx)}
                      className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                      aria-label="لابردن"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* پانێڵی وردی قیست */}
          {saleType === 'installment' && (
            <div className="bg-indigo-950/35 border border-indigo-700/40 rounded-xl p-3 space-y-2.5 text-xs">
              {/* نرخی کاش vs نرخی قیست */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">نرخی کاش / قازانجی قیست:</span>
                <span className="font-mono text-slate-300 flex items-center gap-1.5">
                  <span className="ltr-num">${subtotal}</span>
                  <span className="text-emerald-400 font-bold ltr-num">(+${installmentProfit})</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="text-indigo-200 font-bold">کۆی نرخی قیست ($):</label>
                <input
                  type="number"
                  min={0}
                  value={installmentCustomPrice || ''}
                  onChange={(e) => setInstallmentCustomPrice(Number(e.target.value) || 0)}
                  className="w-28 bg-slate-900 border border-indigo-600/70 rounded-lg px-2 py-1 text-center font-mono text-xs font-black text-indigo-300 focus:outline-none"
                />
              </div>

              {/* هەڵبژاردنی پێشەکی هەیە / بێ پێشەکی */}
              <div className="pt-2 border-t border-indigo-900/60 space-y-1.5">
                <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded-lg text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setHasDownPayment(true);
                      if (paidAmount === 0 && finalTotal > 0) setPaidAmount(Math.round(finalTotal * 0.2));
                    }}
                    className={`py-1 rounded-md transition-colors ${
                      hasDownPayment ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    پێشەکی هەیە
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHasDownPayment(false);
                      setPaidAmount(0);
                    }}
                    className={`py-1 rounded-md transition-colors ${
                      !hasDownPayment ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    بێ پێشەکی ($0)
                  </button>
                </div>

                {hasDownPayment && (
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-300 font-bold">بڕی پێشەکی دراو ($):</span>
                    <input
                      type="number"
                      min={0}
                      max={finalTotal}
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(Math.max(0, Number(e.target.value)))}
                      className="w-28 bg-slate-900 border border-emerald-600/60 rounded-lg px-2 py-1 text-center font-mono text-xs font-black text-emerald-300 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {/* شێوازی دابەشکردن: بڕی دیاریکراوی مانگانە vs ژمارەی مانگ */}
              <div className="pt-2 border-t border-indigo-900/60 space-y-2">
                <div className="grid grid-cols-2 gap-1 bg-slate-900 p-0.5 rounded-lg text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setInstallmentMode('by_monthly_amount')}
                    className={`py-1 rounded-md transition-colors ${
                      installmentMode === 'by_monthly_amount' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    بڕی دیاریکراوی مانگانە
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstallmentMode('by_months')}
                    className={`py-1 rounded-md transition-colors ${
                      installmentMode === 'by_months' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    بەپێی ژمارەی مانگ
                  </button>
                </div>

                {installmentMode === 'by_monthly_amount' ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-sky-300 font-bold">بڕی هەر مانگێک ($):</label>
                      <input
                        type="number"
                        min={1}
                        value={fixedMonthlyAmount || ''}
                        onChange={(e) => setFixedMonthlyAmount(Number(e.target.value) || 0)}
                        className="w-28 bg-slate-900 border border-sky-600/70 rounded-lg px-2 py-1 text-center font-mono text-xs font-black text-sky-300 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {[50, 75, 100, 150, 200].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setFixedMonthlyAmount(v)}
                          className={`flex-1 py-1 rounded-md text-[10px] font-mono font-bold transition-colors ${
                            fixedMonthlyAmount === v
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          ${v}
                        </button>
                      ))}
                    </div>
                    {installmentSchedulePreview.length > 0 && (
                      <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] flex justify-between items-center">
                        <span className="text-slate-400">ژمارەی مانگەکان:</span>
                        <span className="font-bold text-white">
                          {installmentSchedulePreview.length} مانگ
                          {installmentSchedulePreview.length > 1 &&
                            installmentSchedulePreview[installmentSchedulePreview.length - 1].amount !==
                              installmentSchedulePreview[0].amount && (
                              <span className="text-amber-300 mr-1 font-mono">
                                (کۆتا مانگ: ${installmentSchedulePreview[installmentSchedulePreview.length - 1].amount})
                              </span>
                            )}
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="block text-[10px] text-slate-400 mb-0.5">ژمارەی مانگ (١ تا ٣٦):</span>
                      <input
                        type="number"
                        min={1}
                        max={36}
                        value={installmentMonths}
                        onChange={(e) => setInstallmentMonths(Math.max(1, Math.min(36, Number(e.target.value) || 1)))}
                        className="w-full bg-slate-900 border border-sky-700/60 rounded-lg p-1.5 text-center font-mono text-xs font-bold text-white"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 mb-0.5">قیستی هەر مانگێک:</span>
                      <span className="block font-mono font-black text-sky-400 bg-slate-900/90 p-1.5 rounded-lg text-center ltr-num">
                        ${installmentSchedulePreview[0]?.amount ?? 0}
                      </span>
                    </div>
                  </div>
                )}

                {/* بەرواری یەکەم قیست */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-1">
                  <label className="text-[11px] text-slate-300 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span>بەرواری یەکەم قیست:</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="date"
                      value={firstDueDate}
                      onChange={(e) => setFirstDueDate(e.target.value)}
                      className="flex-1 sm:flex-none bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setFirstDueDate(getFirstOfNextMonth())}
                      className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-[11px] text-indigo-300 rounded-lg font-bold whitespace-nowrap shrink-0"
                      title="سەرەتای مانگی داهاتوو"
                    >
                      ١ی مانگ
                    </button>
                  </div>
                </div>

                {/* پێشبینیی خشتەی مانگەکان */}
                {installmentSchedulePreview.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowSchedulePreview((v) => !v)}
                      className="w-full py-1 px-2 bg-slate-900/80 hover:bg-slate-800 border border-slate-800 rounded-lg text-[11px] text-indigo-300 font-bold flex items-center justify-between"
                    >
                      <span>پێشبینیی خشتەی مانگەکان ({installmentSchedulePreview.length} قیست)</span>
                      {showSchedulePreview ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {showSchedulePreview && (
                      <div className="mt-1.5 max-h-32 overflow-y-auto bg-slate-900 border border-slate-800 rounded-lg divide-y divide-slate-800/70 text-[10px]">
                        {installmentSchedulePreview.map((row) => (
                          <div key={row.month} className="px-2.5 py-1 flex items-center justify-between">
                            <span className="text-slate-300 font-bold">مانگی {row.month}</span>
                            <span className="font-mono text-slate-400 ltr-num">{row.due_date}</span>
                            <span className="font-mono font-black text-emerald-400 ltr-num">${row.amount}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* پانێڵی وردی قەرز (بەرواری دانەوە) */}
          {saleType === 'debt' && (
            <div className="bg-rose-950/30 border border-rose-700/40 rounded-xl p-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <label className="text-rose-200 font-bold flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-rose-400" />
                  <span>بەرواری دانەوەی قەرز:</span>
                </label>
                <input
                  type="date"
                  value={debtDueDate}
                  onChange={(e) => setDebtDueDate(e.target.value)}
                  className="bg-slate-900 border border-rose-700/60 rounded-lg px-2 py-1 text-[11px] font-mono text-white"
                />
              </div>
              <div className="flex items-center gap-1">
                {[
                  { label: '٧ ڕۆژ', days: 7 },
                  { label: '١٥ ڕۆژ', days: 15 },
                  { label: '١ مانگ', days: 30 },
                ].map((opt) => (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => setDebtDueDate(addDaysToToday(opt.days))}
                    className="flex-1 py-1 bg-slate-900 hover:bg-slate-800 text-rose-200 rounded-lg text-[10px] font-bold"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* حساباتی سەرەکی جێگیر لە خوارەوە (هەمیشە دیارە) */}
        </div>
        <div className="p-3 bg-slate-950 border-t border-slate-800 space-y-2 shrink-0">
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>کۆی کاڵاکان:</span>
              <span className="font-mono font-semibold text-slate-200 ltr-num">${subtotal}</span>
            </div>

            <div className="flex flex-nowrap items-center justify-between gap-2">
              <span className="text-slate-400 whitespace-nowrap shrink-0">داشکاندن ($):</span>
              <input
                type="number"
                min={0}
                value={discount || ''}
                onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                placeholder="0"
                className="w-24 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-center font-mono text-xs text-rose-400 focus:outline-none shrink-0"
              />
            </div>

            <div className="flex flex-nowrap justify-between items-baseline gap-2 pt-1 border-t border-slate-800">
              <span className="text-sm font-black text-white whitespace-nowrap shrink-0">کۆی کۆتایی:</span>
              <div className="text-left shrink-0">
                <span className="text-lg font-black text-emerald-400 font-mono ltr-num">${finalTotal}</span>
                <span className="block text-[11px] text-slate-500 font-mono ltr-num">
                  {Math.round(finalTotal * (exchangeRate / 100)).toLocaleString()} د.ع
                </span>
              </div>
            </div>

            {saleType !== 'installment' && (
              <div className="flex flex-nowrap items-center justify-between gap-2 pt-1">
                <span className="text-slate-300 font-bold whitespace-nowrap shrink-0">
                  {saleType === 'debt' ? 'بڕی دراو ($):' : 'دراو بە کاش ($):'}
                </span>
                <input
                  type="number"
                  min={0}
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(Number(e.target.value))}
                  className="w-24 sm:w-28 min-w-0 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-center font-mono text-xs font-black text-emerald-300 focus:outline-none focus:border-emerald-500 shrink-0"
                />
              </div>
            )}

            {saleType === 'cash' && finalTotal > 0 && (
              <div className="flex items-center gap-1 pt-0.5">
                <button
                  type="button"
                  onClick={() => setPaidAmount(finalTotal)}
                  className="flex-1 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-[10px] font-bold"
                >
                  تەواو (<span className="ltr-num font-mono">${finalTotal}</span>)
                </button>
                {[25, 50, 100].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setPaidAmount((prev) => (Number(prev) || 0) + amt)}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-300 rounded-lg text-[10px] font-mono font-bold ltr-num"
                  >
                    +${amt}
                  </button>
                ))}
              </div>
            )}

            {changeDue > 0 && (
              <div className="flex justify-between items-center bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-2.5 py-1.5 text-emerald-300 font-bold">
                <span>گەڕانەوە بۆ کڕیار (باق):</span>
                <span className="font-mono ltr-num">
                  ${changeDue} ({Math.round(changeDue * (exchangeRate / 100)).toLocaleString()} د.ع)
                </span>
              </div>
            )}

            {remainingDue > 0 && (
              <div className="flex justify-between text-xs font-bold text-rose-400 pt-1">
                <span>بڕی ماوە ({saleType === 'installment' ? 'قیست' : 'قەرز'}):</span>
                <span className="font-mono ltr-num">${remainingDue}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={loading || cart.length === 0}
            onClick={handleCompleteSale}
            className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-40 text-white rounded-xl text-sm font-black shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4 shrink-0" />
            <span>{loading ? 'تۆماردەکرێت...' : 'بڕینی پسوولە و تەواوکردن'}</span>
          </button>
        </div>
      </div>

      {/* مۆداڵی هەڵبژاردنی IMEI */}
      {showImeiModal && selectedProductForImei && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-5 shadow-2xl">
            <h3 className="text-sm font-black text-white mb-1">
              ئامێرێکی ({selectedProductForImei.name}) هەڵبژێرە بەپێی IMEI:
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              هەر مۆبایلێک خاوەنی کۆدی بێوێنەیە بۆ گەرەنتی و فرۆشتنی قیست.
            </p>

            <div className="max-h-64 overflow-y-auto space-y-2">
              {availablePhones.map((ph: any) => (
                <div
                  key={ph.id}
                  onClick={() => {
                    addToCartDirect({
                      product_id: selectedProductForImei.id,
                      phone_item_id: ph.id,
                      item_name: `${selectedProductForImei.name} (${ph.storage || ''} ${ph.color || ''})`.trim(),
                      brand: selectedProductForImei.brand,
                      imei: ph.imei_1,
                      quantity: 1,
                      unit_price: ph.sell_price_usd || selectedProductForImei.sell_price_usd,
                      unit_cost: ph.cost_price_usd || selectedProductForImei.cost_price_usd,
                      type: 'phone',
                    });
                    setShowImeiModal(false);
                  }}
                  className="p-3 bg-slate-950 border border-slate-800 hover:border-indigo-500 rounded-xl flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div>
                    <div className="font-mono text-xs font-bold text-slate-200">IMEI: {ph.imei_1}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      ڕەنگ: {ph.color || 'دیاری نەکراو'} | بیرگە: {ph.storage || '—'} | پاتری: {ph.battery_health ? `${ph.battery_health}%` : '—'}
                    </div>
                  </div>
                  <div className="text-left">
                    <span className="text-xs font-black text-emerald-400 font-mono ltr-num">${ph.sell_price_usd}</span>
                    <span className={`block text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      ph.condition === 'new' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                    }`}>
                      {ph.condition === 'new' ? 'نوێ' : 'بەکارهاتوو'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 text-left">
              <button
                type="button"
                onClick={() => setShowImeiModal(false)}
                className="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold"
              >
                پاشگەزبوونەوە
              </button>
            </div>
          </div>
        </div>
      )}

      {/* مۆداڵی زیادکردنی خێرای کڕیار بە کەفیل */}
      {showAddCustomerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 shadow-2xl">
            <h3 className="text-sm font-black text-white mb-3">زیادکردنی کڕیاری نوێ (لەگەڵ کەفیل)</h3>
            <form onSubmit={handleQuickAddCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">ناوی تەواوی کڕیار:</label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-white"
                  placeholder="بۆ نموونە: دیار محمد"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">ژمارەی مۆبایل:</label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-white text-right font-mono"
                  placeholder="0750 000 0000"
                />
              </div>

              <div className="pt-2 border-t border-slate-800">
                <label className="block text-xs font-medium text-indigo-300 mb-1">ناوی کەفیل (بۆ قیست):</label>
                <input
                  type="text"
                  value={newGuarantorName}
                  onChange={(e) => setNewGuarantorName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-white"
                  placeholder="ناوی کەفیلەکە بنووسە"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-indigo-300 mb-1">مۆبایلی کەفیل:</label>
                <input
                  type="text"
                  dir="ltr"
                  value={newGuarantorPhone}
                  onChange={(e) => setNewGuarantorPhone(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs text-white text-right font-mono"
                  placeholder="0770 000 0000"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddCustomerModal(false)}
                  className="px-3.5 py-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-semibold"
                >
                  داخستن
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold"
                >
                  تۆمارکردن
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
