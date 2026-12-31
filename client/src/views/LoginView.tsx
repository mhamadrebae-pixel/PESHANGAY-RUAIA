import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Smartphone, Lock, User, AlertCircle, ArrowLeft, Store } from 'lucide-react';

export const LoginView: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login({ username: username.trim(), password });
    } catch (err: any) {
      setError(err.message || 'ناوی بەکارهێنەر یان تێپەڕەوشە هەڵەیە.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* ڕووناکی و گرادیەنتی نەرم بۆ چاو */}
      <div className="absolute top-1/4 -right-20 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -left-20 w-96 h-96 bg-sky-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl relative z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600 to-sky-500 mx-auto flex items-center justify-center text-white shadow-xl shadow-indigo-600/25 mb-4">
            <Smartphone className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white">دوکانی مۆبایلی روئیا</h1>
          <p className="text-xs text-slate-400 mt-1">تکایە ناوی بەکارهێنەر و تێپەڕەوشە بنووسە بۆ چوونەژوورەوە</p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-2 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">ناوی بەکارهێنەر (Username)</label>
            <div className="relative">
              <input
                type="text"
                required
                autoFocus
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                dir="ltr"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pr-4 pl-10 py-3 text-sm text-white text-left placeholder-slate-500 focus:outline-none transition-colors font-mono"
                placeholder="admin"
              />
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">تێپەڕەوشە (Password)</label>
            <div className="relative">
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                dir="ltr"
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pr-4 pl-10 py-3 text-sm text-white text-left placeholder-slate-500 focus:outline-none transition-colors font-mono"
                placeholder="••••••••"
              />
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5 pointer-events-none" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 mt-2 bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-500 hover:to-sky-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>{loading ? 'چاوەڕوانبە...' : 'چوونەژوورەوە'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-800/80 text-center">
          <a
            href="/shop"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Store className="w-4 h-4 shrink-0" />
            <span>فرۆشگای ئۆنڵاینی کڕیاران</span>
          </a>
        </div>
      </div>
    </div>
  );
};
