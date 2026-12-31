import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import {
  DollarSign,
  Bell,
  Barcode,
  Clock,
  Calendar,
  Maximize2,
  RefreshCw,
  CheckCircle2,
  TrendingUp,
  UserCheck,
  Menu,
} from 'lucide-react';

interface HeaderProps {
  onOpenScanModal: () => void;
  onNavigateTab: (tab: any) => void;
  onOpenMobileMenu?: () => void;
  onExchangeRateChanged?: () => void;
  settingsVersion?: number;
  stats?: any;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenScanModal,
  onNavigateTab,
  onOpenMobileMenu,
  onExchangeRateChanged,
  settingsVersion = 0,
  stats,
}) => {
  const { user, isAdmin } = useAuth();
  const [time, setTime] = useState(new Date());
  const [exchangeRate, setExchangeRate] = useState<string>('153000');
  const [isEditingRate, setIsEditingRate] = useState(false);
  const [tempRate, setTempRate] = useState(exchangeRate);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [showAlertsDropdown, setShowAlertsDropdown] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    async function loadSettings() {
      try {
        const settingsRes = await api.getSettings();
        if (settingsRes.success && settingsRes.settings?.exchange_rate) {
          setExchangeRate(settingsRes.settings.exchange_rate);
          setTempRate(settingsRes.settings.exchange_rate);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadSettings();
  }, [settingsVersion]);

  useEffect(() => {
    async function loadAlerts() {
      try {
        const alertsRes = await api.getInstallmentAlerts();
        if (alertsRes.success && alertsRes.alerts) {
          setAlerts(alertsRes.alerts);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadAlerts();
  }, [stats]);

  const handleSaveRate = async () => {
    const rateNum = parseFloat(tempRate);
    if (!isNaN(rateNum) && rateNum > 0) {
      try {
        await api.updateSettings({ exchange_rate: tempRate });
        setExchangeRate(tempRate);
        setIsEditingRate(false);
        onExchangeRateChanged?.();
      } catch (err: any) {
        alert(err.message || 'هەڵە لە گۆڕینی نرخی دۆلار');
      }
    }
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const todayAmount = stats?.today?.total_amount || 0;
  const todayCount = stats?.today?.count || 0;

  return (
    <header className="h-14 lg:h-16 bg-slate-900 border-b border-slate-800 px-2.5 sm:px-4 flex items-center justify-between gap-2 shadow-md text-slate-100 select-none z-20 shrink-0">
      {/* لای ڕاست: مینیوی مۆبایل + فرۆشی ئەمڕۆ + نرخی دۆلار */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 flex items-center justify-center shrink-0"
          title="لیستی بەشەکان"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* فرۆشی ئەمڕۆ */}
        <div className="bg-slate-800/80 border border-slate-700/60 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow-sm shrink-0">
          <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400 shrink-0" />
          <span className="text-xs text-slate-400 font-semibold hidden md:inline">فرۆشی ئەمڕۆ:</span>
          <span className="text-xs sm:text-sm font-black text-white font-mono ltr-num">
            ${todayAmount.toLocaleString()}
          </span>
          <span className="hidden sm:inline text-[11px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-1.5 py-0.5 rounded-md font-bold">
            {todayCount} پسوولە
          </span>
        </div>

        {/* نرخی دۆلار */}
        <div className="flex items-center">
          {isEditingRate && isAdmin ? (
            <div className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl border border-indigo-500 shadow-md">
              <input
                type="number"
                value={tempRate}
                onChange={(e) => setTempRate(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveRate()}
                className="w-20 sm:w-24 px-2 py-1 text-xs font-bold bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none text-center font-mono"
                autoFocus
              />
              <button
                type="button"
                onClick={handleSaveRate}
                className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-500 transition-colors"
                title="پاشەکەوتکردن"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (!isAdmin) return;
                setTempRate(exchangeRate);
                setIsEditingRate(true);
              }}
              title={isAdmin ? 'کلیک بکە بۆ گۆڕینی نرخی دۆلار بە دینار' : 'نرخی ڕۆژی دۆلار'}
              className={`flex items-center gap-1 bg-slate-800/80 border border-slate-700/70 text-slate-200 px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold transition-colors ${
                isAdmin ? 'hover:bg-slate-800 cursor-pointer' : 'cursor-default'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="ltr-num font-mono hidden sm:inline">$100 = {Number(exchangeRate).toLocaleString()}</span>
              <span className="ltr-num font-mono sm:hidden">{Math.round(Number(exchangeRate) / 1000)}k</span>
              {isAdmin && <RefreshCw className="w-3 h-3 text-slate-400 hidden sm:inline" />}
            </button>
          )}
        </div>
      </div>

      {/* لای چەپ: سکانەر + کاتژمێر (دێسکتۆپ) + ئاگاداری + کارمەند */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* دوگمەی سکانەری خێرا */}
        <button
          type="button"
          onClick={onOpenScanModal}
          className="h-10 sm:h-auto flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-800 border border-slate-700/70 text-sky-300 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors"
          title="سکانکردنی خێرای بارکۆد یان IMEI (F2)"
        >
          <Barcode className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="hidden sm:inline">سکانەر (F2)</span>
        </button>

        {/* بەروار و کاتژمێر (تەنها لە تابلێت و کۆمپیوتەر) */}
        <div className="hidden xl:flex items-center gap-2.5 text-xs text-slate-400 font-medium border-l border-slate-800 pl-3">
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span className="font-mono ltr-num">
              {time.getFullYear()}-{String(time.getMonth() + 1).padStart(2, '0')}-{String(time.getDate()).padStart(2, '0')}
            </span>
          </div>
          <div className="flex items-center gap-1 text-slate-200 font-mono font-bold">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span className="ltr-num">{time.toLocaleTimeString('en-US', { hour12: true })}</span>
          </div>
        </div>

        {/* زەنگی ئاگاداری قیستەکان */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAlertsDropdown(!showAlertsDropdown)}
            className="relative z-50 w-10 h-10 sm:w-auto sm:h-auto sm:p-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 transition-colors flex items-center justify-center"
            title="ئاگاداری قیستە نزیک و دواکەوتووەکان"
            aria-label="ئاگاداری قیستەکان"
          >
            <Bell className="w-4 h-4" />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse">
                {alerts.length}
              </span>
            )}
          </button>

          {showAlertsDropdown && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowAlertsDropdown(false)} />
              <div className="fixed sm:absolute left-2 right-2 sm:right-auto sm:left-0 top-16 sm:top-full sm:mt-2 sm:w-80 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl z-50 overflow-hidden text-right">
                <div className="p-3 border-b border-slate-700 flex items-center justify-between bg-slate-850">
                  <span className="text-xs font-bold text-white">ئاگاداری قیستەکان</span>
                  <span className="text-[10px] bg-rose-500/20 text-rose-300 px-2 py-0.5 rounded-full font-bold">
                    {alerts.length} قیست
                  </span>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-slate-700/60">
                  {alerts.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-400">هیچ قیستێکی دواکەوتوو نییە.</div>
                  ) : (
                    alerts.map((al) => (
                      <div
                        key={al.id}
                        onClick={() => {
                          onNavigateTab('installments');
                          setShowAlertsDropdown(false);
                        }}
                        className="p-3 hover:bg-slate-750 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-white mb-0.5">
                          <span>{al.customer_name}</span>
                          <span className="text-emerald-400 font-mono ltr-num">${al.remaining_for_month ?? al.amount}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 flex justify-between">
                          <span>ئامێر: {al.product_name}</span>
                          <span className="text-rose-400 font-mono font-medium ltr-num">{al.due_date}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* دوگمەی Fullscreen (تەنها بۆ دێسکتۆپ) */}
        <button
          type="button"
          onClick={toggleFullScreen}
          className="hidden sm:flex p-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 transition-colors"
          title="شاشەی تەواو (Fullscreen)"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {/* دۆخی کارمەند (لە دێسکتۆپ؛ لە مۆبایل لەناو سایبارە) */}
        <div className="hidden md:flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1.5 rounded-xl text-emerald-400 text-xs font-bold">
          <UserCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="max-w-[110px] truncate">{user?.name || 'کاشێر'}</span>
        </div>
      </div>
    </header>
  );
};
