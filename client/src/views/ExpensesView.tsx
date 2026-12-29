import React, { useState, useEffect } from 'react';
import { Expense } from '../types';
import { api } from '../api/client';
import { Receipt, Plus, Search, Trash2, DollarSign, X } from 'lucide-react';

export const ExpensesView: React.FC = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category: 'other' as Expense['category'],
    amount_usd: 0,
    amount_iqd: 0,
    notes: '',
  });

  useEffect(() => {
    loadExpenses();
  }, []);

  async function loadExpenses() {
    setLoading(true);
    try {
      const res = await api.getExpenses();
      if (res.success) {
        setExpenses(res.expenses);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || (formData.amount_usd <= 0 && formData.amount_iqd <= 0)) {
      alert('تکایە ناونیشان و بڕی خەرجی دیاری بکە.');
      return;
    }

    try {
      await api.createExpense(formData);
      setShowModal(false);
      setFormData({ title: '', category: 'other', amount_usd: 0, amount_iqd: 0, notes: '' });
      loadExpenses();
    } catch (err: any) {
      alert(err.message || 'هەڵە لە زیادکردنی خەرجی');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('ئایا دڵنیایت لە سڕینەوەی ئەم خەرجییە؟')) return;
    try {
      await api.deleteExpense(id);
      loadExpenses();
    } catch (err: any) {
      alert(err.message || 'تەنها بەڕێوەبەر دەتوانێت خەرجی بسڕێتەوە.');
    }
  };

  const totalUsd = expenses.reduce((sum, e) => sum + (e.amount_usd || 0), 0);
  const totalIqd = expenses.reduce((sum, e) => sum + (e.amount_iqd || 0), 0);

  const categoryNames: Record<string, string> = {
    rent: 'کرێی دوکان',
    salary: 'مووچەی کارمەند',
    utilities: 'کارەبا و ئینتەرنێت',
    hospitality: 'میوانداری (چا و قاوە)',
    equipment: 'پێداویستی و ئامێر',
    other: 'خەرجی تر',
  };

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-950 text-slate-100">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-xl font-black text-white">بەشی خەرجییەکانی دوکان (Expenses)</h2>
          <p className="text-xs text-slate-400 mt-0.5">تۆمارکردنی خەرجییەکانی کرێ، مووچە، کارەبا، و چا و قاوە بۆ هەژمارکردنی دروستی قازانج</p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 flex items-center gap-1.5 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>تۆمارکردنی خەرجی نوێ</span>
        </button>
      </div>

      {/* کارتی کۆی خەرجییەکان */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs block">کۆی خەرجی بە دۆلار ($ USD):</span>
            <span className="text-xl font-black text-rose-400 font-mono">${totalUsd.toLocaleString()}</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center font-bold">
            $
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs block">کۆی خەرجی بە دینار (IQD):</span>
            <span className="text-xl font-black text-amber-400 font-mono">{totalIqd.toLocaleString()} د.ع</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center text-xs font-bold">
            IQD
          </div>
        </div>
      </div>

      {/* خشتەی خەرجییەکان */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
              <tr>
                <th className="p-3.5">ناونیشانی خەرجی</th>
                <th className="p-3.5">پۆلێن</th>
                <th className="p-3.5 text-left text-rose-400">بڕی دۆلار ($)</th>
                <th className="p-3.5 text-left text-amber-400">بڕی دینار</th>
                <th className="p-3.5">بەروار</th>
                <th className="p-3.5">تۆمارکار</th>
                <th className="p-3.5 text-center">سڕینەوە</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-500">
                    هیچ خەرجییەک تۆمار نەکراوە.
                  </td>
                </tr>
              ) : (
                expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-850/60 transition-colors">
                    <td className="p-3.5 font-bold text-slate-200">
                      {e.title}
                      {e.notes && <div className="text-[10px] text-slate-400 font-normal">{e.notes}</div>}
                    </td>
                    <td className="p-3.5">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                        {categoryNames[e.category] || e.category}
                      </span>
                    </td>
                    <td className="p-3.5 text-left font-mono font-bold text-rose-400">
                      {e.amount_usd > 0 ? `$${e.amount_usd}` : '—'}
                    </td>
                    <td className="p-3.5 text-left font-mono text-amber-400 font-medium">
                      {e.amount_iqd > 0 ? `${e.amount_iqd.toLocaleString()} د.ع` : '—'}
                    </td>
                    <td className="p-3.5 font-mono text-slate-400">
                      {e.expense_date?.slice(0, 10)}
                    </td>
                    <td className="p-3.5 text-slate-300">
                      {e.cashier_name || 'ئەدمین'}
                    </td>
                    <td className="p-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => handleDelete(e.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                        title="سڕینەوە"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-100">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <h3 className="text-sm font-black text-white">تۆمارکردنی خەرجی نوێ</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">ناونیشانی خەرجی:</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="بۆ نموونە: کرێی مانگی ١١، یان کارەبا"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">پۆلێن:</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                >
                  <option value="rent">کرێی دوکان</option>
                  <option value="salary">مووچەی کارمەند</option>
                  <option value="utilities">کارەبا و ئینتەرنێت</option>
                  <option value="hospitality">میوانداری (چا و قاوە)</option>
                  <option value="equipment">پێداویستی و ئامێر</option>
                  <option value="other">خەرجی تر</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">بڕ بە دۆلار ($):</label>
                  <input
                    type="number"
                    value={formData.amount_usd}
                    onChange={(e) => setFormData({ ...formData, amount_usd: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">بڕ بە دینار (IQD):</label>
                  <input
                    type="number"
                    value={formData.amount_iqd}
                    onChange={(e) => setFormData({ ...formData, amount_iqd: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">تێبینی:</label>
                <input
                  type="text"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="وردەکاری زیاتر..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl font-semibold"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold"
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
