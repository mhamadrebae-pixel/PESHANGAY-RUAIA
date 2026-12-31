import React, { useState, useEffect } from 'react';
import { AuditLog } from '../types';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  User,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
} from 'lucide-react';

function safeFormatJson(raw?: string): string {
  if (!raw) return '';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export const AuditView: React.FC = () => {
  const { isAdmin } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedModule, setSelectedModule] = useState<string>('');
  const [selectedAction, setSelectedAction] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);

  useEffect(() => {
    if (isAdmin) {
      loadLogs();
    } else {
      setLoading(false);
    }
  }, [selectedModule, selectedAction, isAdmin]);

  async function loadLogs(overrideSearch?: string) {
    setLoading(true);
    try {
      const res = await api.getAuditLogs({
        module: selectedModule,
        action: selectedAction,
        search: overrideSearch !== undefined ? overrideSearch : searchQuery,
      });
      if (res.success) {
        setLogs(res.logs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs();
  };

  if (!isAdmin) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-950 text-slate-400 text-center">
        <ShieldAlert className="w-12 h-12 text-amber-400 mb-3" />
        <h3 className="text-base font-bold text-white mb-1">ئەم بەشە تایبەتە بە بەڕێوەبەر (Admin)</h3>
        <p className="text-xs text-slate-400">تەنها بەڕێوەبەری سەرەکی دەتوانێت ئەرشیفی چالاکییەکان ببینێت.</p>
      </div>
    );
  }

  const actionColors: Record<string, string> = {
    SALE: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    PAYMENT: 'bg-sky-500/20 text-sky-400 border-sky-500/30',
    CREATE: 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
    UPDATE: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    DELETE: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    LOGIN: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-950 text-slate-100">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-white">
            ئەرشیفی وردی چالاکییەکانی دوکان <span className="ltr-num whitespace-nowrap text-slate-400 text-sm font-bold">(Audit Trail)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            تۆماری تەواوەتی هەموو جوڵەیەک: کێ کردی، کەی کردی، چی فرۆشرا، کەی نرخ گۆڕدرا، و کێ قیستی وەرگرت
          </p>
        </div>
      </div>

      {/* هێڵی فلتەرەکان */}
      <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2.5 text-xs">
        <form onSubmit={handleSearchSubmit} className="relative sm:col-span-2 lg:flex-1 lg:min-w-[220px]">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="گەڕان بە ڕوونکردنەوە، ناوی کارمەند، ژمارەی پسوولە..."
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:py-2 pl-8 text-xs text-white focus:outline-none focus:border-indigo-500"
          />
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3 sm:top-2.5" />
        </form>

        <select
          value={selectedModule}
          onChange={(e) => setSelectedModule(e.target.value)}
          className="w-full lg:w-auto bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:py-2 text-xs text-slate-300 focus:outline-none"
        >
          <option value="">هەموو بەشەکان</option>
          <option value="SALES">فرۆشتن (SALES)</option>
          <option value="INSTALLMENTS">قیستەکان (INSTALLMENTS)</option>
          <option value="DEBTS">قەرزەکان (DEBTS)</option>
          <option value="INVENTORY">کۆگا و نرخەکان (INVENTORY)</option>
          <option value="CUSTOMERS">کڕیاران و کەفیل (CUSTOMERS)</option>
          <option value="SUPPLIERS">دابینکەران (SUPPLIERS)</option>
          <option value="PURCHASES">کڕینی کۆگا (PURCHASES)</option>
          <option value="EXPENSES">خەرجییەکان (EXPENSES)</option>
          <option value="AUTH">چوونەژوورەوە (AUTH)</option>
          <option value="SETTINGS">ڕێکخستنەکان (SETTINGS)</option>
        </select>

        <select
          value={selectedAction}
          onChange={(e) => setSelectedAction(e.target.value)}
          className="w-full lg:w-auto bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 sm:py-2 text-xs text-slate-300 focus:outline-none"
        >
          <option value="">هەموو جۆرە کردارەکان</option>
          <option value="SALE">فرۆشتن (SALE)</option>
          <option value="PAYMENT">وەرگرتنی پارە (PAYMENT)</option>
          <option value="CREATE">زیادکردن (CREATE)</option>
          <option value="UPDATE">دەستکاریکردن (UPDATE)</option>
          <option value="DELETE">سڕینەوە (DELETE)</option>
          <option value="LOGIN">چوونەژوورەوە (LOGIN)</option>
        </select>

        {(selectedModule || selectedAction || searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setSelectedModule('');
              setSelectedAction('');
              setSearchQuery('');
              loadLogs('');
            }}
            className="w-full sm:col-span-2 lg:w-auto px-3 py-2.5 sm:py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-[11px] font-bold"
          >
            پاککردنەوە
          </button>
        )}
      </div>

      {/* لیستی کارتی مۆبایل */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">بارکردن...</div>
        ) : logs.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
            هیچ لۆگێکی ئەرشیف بەپێی ئەم فلتەرە نەدۆزرایەوە.
          </div>
        ) : (
          logs.map((log) => {
            const isExpanded = expandedLogId === log.id;
            const hasDetails = Boolean(log.old_values || log.new_values);
            return (
              <div key={log.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                      actionColors[log.action] || 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}>
                      {log.action}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{log.module}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500 ltr-num">{log.created_at}</span>
                </div>

                <div className="text-slate-200 font-medium leading-relaxed">{log.description}</div>

                <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/80">
                  <span className="font-bold text-slate-300 text-[11px] inline-flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{log.user_name}</span>
                  </span>

                  {hasDetails && (
                    <button
                      type="button"
                      onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <span>{isExpanded ? 'داخستن' : 'وردەکاری'}</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <div className="space-y-2 pt-2">
                    {log.old_values && (
                      <div className="bg-slate-950 border border-rose-900/40 rounded-xl p-2.5">
                        <span className="text-[10px] font-bold text-rose-400 block mb-1">داتای پێشوو (Old Values):</span>
                        <pre dir="ltr" className="text-left text-slate-300 overflow-x-auto text-[10px] whitespace-pre-wrap break-all">
                          {safeFormatJson(log.old_values)}
                        </pre>
                      </div>
                    )}
                    {log.new_values && (
                      <div className="bg-slate-950 border border-emerald-900/40 rounded-xl p-2.5">
                        <span className="text-[10px] font-bold text-emerald-400 block mb-1">داتای نوێ (New Values):</span>
                        <pre dir="ltr" className="text-left text-slate-300 overflow-x-auto text-[10px] whitespace-pre-wrap break-all">
                          {safeFormatJson(log.new_values)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* خشتەی ئەرشیف (دێسکتۆپ) */}
      <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-850 text-slate-400 border-b border-slate-800 font-bold">
              <tr>
                <th className="p-3">بەروار و کات</th>
                <th className="p-3">کارمەند</th>
                <th className="p-3">کردار / بەش</th>
                <th className="p-3">ڕوونکردنەوەی چالاکی</th>
                <th className="p-3 text-center">وردەکاری</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-10 text-slate-500">بارکردن...</td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-500">
                    هیچ لۆگێکی ئەرشیف بەپێی ئەم فلتەرە نەدۆزرایەوە.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isExpanded = expandedLogId === log.id;
                  const hasDetails = Boolean(log.old_values || log.new_values);

                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-slate-850/60 transition-colors">
                        <td className="p-3 font-mono text-[11px] text-slate-400 whitespace-nowrap ltr-num">
                          {log.created_at}
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <span className="font-bold text-white inline-flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span>{log.user_name}</span>
                          </span>
                        </td>

                        <td className="p-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${
                              actionColors[log.action] || 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}>
                              {log.action}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">{log.module}</span>
                          </div>
                        </td>

                        <td className="p-3 text-slate-200 font-medium leading-relaxed">
                          {log.description}
                        </td>

                        <td className="p-3 text-center whitespace-nowrap">
                          {hasDetails ? (
                            <button
                              type="button"
                              onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                            >
                              <span>{isExpanded ? 'داخستن' : 'پیشاندان'}</span>
                              {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                          ) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-950/90 border-t border-slate-800">
                          <td colSpan={5} className="p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                              {log.old_values && (
                                <div className="bg-slate-900 border border-rose-900/40 rounded-xl p-3">
                                  <span className="text-[11px] font-bold text-rose-400 block mb-1.5 font-sans">
                                    داتای پێشوو (Old Values):
                                  </span>
                                  <pre dir="ltr" className="text-left text-slate-300 overflow-x-auto text-[11px] whitespace-pre-wrap break-all">
                                    {safeFormatJson(log.old_values)}
                                  </pre>
                                </div>
                              )}

                              {log.new_values && (
                                <div className="bg-slate-900 border border-emerald-900/40 rounded-xl p-3">
                                  <span className="text-[11px] font-bold text-emerald-400 block mb-1.5 font-sans">
                                    داتای نوێ یان تۆمارکراو (New Values):
                                  </span>
                                  <pre dir="ltr" className="text-left text-slate-300 overflow-x-auto text-[11px] whitespace-pre-wrap break-all">
                                    {safeFormatJson(log.new_values)}
                                  </pre>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
