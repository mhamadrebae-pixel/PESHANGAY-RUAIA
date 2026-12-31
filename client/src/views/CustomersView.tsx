import React, { useState, useEffect } from 'react';
import { Customer } from '../types';
import { api } from '../api/client';
import { Users, Search, Plus, UserPlus, Edit3, Phone, ShieldCheck, X } from 'lucide-react';

export const CustomersView: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // مۆداڵی زیادکردن و دەستکاری
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    alternate_phone: '',
    national_id: '',
    address: '',
    guarantor_name: '',
    guarantor_phone: '',
    guarantor_national_id: '',
    guarantor_address: '',
    notes: '',
  });

  useEffect(() => {
    loadCustomers();
  }, []);

  async function loadCustomers() {
    setLoading(true);
    try {
      const res = await api.getCustomers();
      if (res.success) {
        setCustomers(res.customers);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCustomer) {
        await api.updateCustomer(editingCustomer.id, formData);
      } else {
        await api.createCustomer(formData);
      }
      setShowModal(false);
      setEditingCustomer(null);
      resetForm();
      loadCustomers();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە پاشەکەوتکردنی کڕیار');
    }
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      phone: '',
      alternate_phone: '',
      national_id: '',
      address: '',
      guarantor_name: '',
      guarantor_phone: '',
      guarantor_national_id: '',
      guarantor_address: '',
      notes: '',
    });
  };

  const filtered = customers.filter((c) => {
    const matchesSearch = searchQuery
      ? c.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone?.includes(searchQuery) ||
        c.guarantor_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.national_id?.includes(searchQuery)
      : true;
    return matchesSearch;
  });

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-950 text-slate-100">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">کڕیاران و تۆماری کەفیلەکان</h2>
          <p className="text-xs text-slate-400 mt-0.5">زانیاری کەسی، کارتی نیشتمانی، مۆبایل، و کەفیل بۆ مامەڵەی قیست و قەرز</p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setEditingCustomer(null);
            setShowModal(true);
          }}
          className="w-full sm:w-auto px-4 py-2.5 sm:py-2 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-1.5 transition-all"
        >
          <UserPlus className="w-4 h-4" />
          <span>زیادکردنی کڕیاری نوێ</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="گەڕان بە ناوی کڕیار، مۆبایل یان ناوی کەفیل..."
          className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 sm:py-2 pl-9 text-xs text-white focus:outline-none focus:border-indigo-500"
        />
        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>

      {/* لیستی کارتی مۆبایل */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">بارکردن...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            هیچ کڕیارێک نەدۆزرایەوە.
          </div>
        ) : (
          filtered.map((c) => (
            <div key={c.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-white text-sm truncate">{c.full_name}</div>
                  <div className="font-mono text-slate-300 text-[11px] mt-0.5 ltr-num">{c.phone}</div>
                  {c.address && <div className="text-[11px] text-slate-400 mt-0.5">{c.address}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCustomer(c);
                    setFormData({
                      full_name: c.full_name,
                      phone: c.phone,
                      alternate_phone: c.alternate_phone || '',
                      national_id: c.national_id || '',
                      address: c.address || '',
                      guarantor_name: c.guarantor_name || '',
                      guarantor_phone: c.guarantor_phone || '',
                      guarantor_national_id: c.guarantor_national_id || '',
                      guarantor_address: c.guarantor_address || '',
                      notes: c.notes || '',
                    });
                    setShowModal(true);
                  }}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl shrink-0"
                  title="دەستکاری زانیاری کڕیار"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>

              {c.guarantor_name && (
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2">
                  <span className="text-indigo-300 font-bold">کەفیل: {c.guarantor_name}</span>
                  <span className="font-mono text-slate-400 ltr-num">{c.guarantor_phone}</span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 bg-slate-950/70 border border-slate-800/80 rounded-xl p-2 text-center">
                <div>
                  <span className="text-[10px] text-slate-400 block">قەرز</span>
                  <span className="font-mono font-bold text-rose-400 ltr-num">${c.total_debt || 0}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">قیستی چالاک</span>
                  <span className="font-mono font-bold text-sky-400">{c.active_installments_count || 0}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">ناسنامە</span>
                  <span className="font-mono text-slate-400 text-[10px] truncate block">{c.national_id || '—'}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* خشتەی دێسکتۆپ */}
      <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
              <tr>
                <th className="p-3.5">ناوی کڕیار</th>
                <th className="p-3.5">مۆبایل / ناونیشان</th>
                <th className="p-3.5">کارتی نیشتمانی</th>
                <th className="p-3.5">کەفیلی دەستەبەر (Guarantor)</th>
                <th className="p-3.5 text-rose-400">قەرزی نەدراو</th>
                <th className="p-3.5 text-sky-400">قیستی چالاک</th>
                <th className="p-3.5 text-center">کردار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500">
                    هیچ کڕیارێک نەدۆزرایەوە.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-850/60 transition-colors">
                    <td className="p-3.5 font-bold text-slate-200">
                      {c.full_name}
                    </td>
                    <td className="p-3.5">
                      <div className="font-mono text-slate-300 ltr-num">{c.phone}</div>
                      {c.address && <div className="text-[10px] text-slate-500">{c.address}</div>}
                    </td>
                    <td className="p-3.5 font-mono text-slate-400">
                      {c.national_id || '—'}
                    </td>
                    <td className="p-3.5">
                      {c.guarantor_name ? (
                        <div>
                          <span className="font-bold text-indigo-300">{c.guarantor_name}</span>
                          <span className="block font-mono text-[10px] text-slate-400 ltr-num">{c.guarantor_phone}</span>
                        </div>
                      ) : (
                        <span className="text-slate-600 text-[11px]">نییە</span>
                      )}
                    </td>
                    <td className="p-3.5 font-bold font-mono text-rose-400">
                      ${c.total_debt || 0}
                    </td>
                    <td className="p-3.5 font-bold font-mono text-sky-400">
                      {c.active_installments_count || 0}
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomer(c);
                          setFormData({
                            full_name: c.full_name,
                            phone: c.phone,
                            alternate_phone: c.alternate_phone || '',
                            national_id: c.national_id || '',
                            address: c.address || '',
                            guarantor_name: c.guarantor_name || '',
                            guarantor_phone: c.guarantor_phone || '',
                            guarantor_national_id: c.guarantor_national_id || '',
                            guarantor_address: c.guarantor_address || '',
                            notes: c.notes || '',
                          });
                          setShowModal(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                        title="دەستکاری زانیاری کڕیار"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-100">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-4 sm:p-5 shadow-2xl overflow-y-auto max-h-[90dvh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <h3 className="text-sm font-black text-white">
                {editingCustomer ? 'دەستکاریکردنی زانیاری کڕیار' : 'زیادکردنی کڕیاری نوێ لەگەڵ کەفیل'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-slate-300 font-medium mb-1">ناوی سیانی کڕیار:</label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">ژمارەی مۆبایلی سەرەکی:</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-right font-mono"
                    placeholder="0750 000 0000"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">ژمارەی دووەم (ئارەزوومەندانە):</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={formData.alternate_phone}
                    onChange={(e) => setFormData({ ...formData, alternate_phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-right font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">کارتی نیشتمانی / ناسنامە:</label>
                  <input
                    type="text"
                    value={formData.national_id}
                    onChange={(e) => setFormData({ ...formData, national_id: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">ناونیشان (شار / گەڕەک):</label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>

                {/* زانیاری کەفیل */}
                <div className="sm:col-span-2 pt-3 border-t border-slate-800">
                  <h4 className="text-xs font-bold text-indigo-400 mb-2 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>زانیاری کەفیلی دەستەبەر (بۆ مامەڵەی قیست)</span>
                  </h4>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">ناوی تەواوی کەفیل:</label>
                  <input
                    type="text"
                    value={formData.guarantor_name}
                    onChange={(e) => setFormData({ ...formData, guarantor_name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">ژمارەی مۆبایلی کەفیل:</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={formData.guarantor_phone}
                    onChange={(e) => setFormData({ ...formData, guarantor_phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-right font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 bg-slate-800 text-slate-300 hover:text-white rounded-xl font-semibold"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold"
                >
                  {editingCustomer ? 'نوێکردنەوە' : 'تۆمارکردن'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
