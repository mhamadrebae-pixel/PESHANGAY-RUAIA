import React from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  CalendarCheck,
  CreditCard,
  Users,
  DollarSign,
  History,
  Settings,
  AlertTriangle,
  Smartphone,
  LogOut,
  User as UserIcon,
  Clock,
  FileText,
  Truck,
  X,
  Store,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { TabType } from '../types';

interface SidebarProps {
  activeTab: TabType;
  onSelectTab: (tab: TabType) => void;
  lowStockCount?: number;
  overdueInstallmentsCount?: number;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  lowStockCount = 0,
  overdueInstallmentsCount = 0,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  const { user, logout, isAdmin } = useAuth();

  const menuItems = [
    {
      id: 'dashboard' as TabType,
      label: 'داشبۆردی سەرەکی',
      icon: LayoutDashboard,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'pos' as TabType,
      label: 'خاڵی فرۆشتن (POS)',
      icon: ShoppingCart,
      badge: 'F2',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
    },
    {
      id: 'sales' as TabType,
      label: 'پسوولە و فرۆشتنەکان',
      icon: FileText,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'inventory' as TabType,
      label: 'کاڵاکان و کۆگا (IMEI)',
      icon: Package,
      badge: lowStockCount > 0 ? `${lowStockCount}` : null,
      badgeColor: 'bg-amber-500 text-slate-950 font-black animate-pulse',
    },
    {
      id: 'installments' as TabType,
      label: 'بەشی قیستەکان',
      icon: CalendarCheck,
      badge: overdueInstallmentsCount > 0 ? `${overdueInstallmentsCount}` : null,
      badgeColor: 'bg-rose-500 text-white font-bold animate-pulse',
    },
    {
      id: 'debts' as TabType,
      label: 'قەرزەکانی کڕیاران',
      icon: CreditCard,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'customers' as TabType,
      label: 'کڕیاران و کەفیل',
      icon: Users,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'suppliers' as TabType,
      label: 'دابینکەران و کڕینی کۆگا',
      icon: Truck,
      badge: null,
      badgeColor: '',
    },
    {
      id: 'expenses' as TabType,
      label: 'خەرجییەکان',
      icon: DollarSign,
      badge: null,
      badgeColor: '',
    },
    ...(isAdmin
      ? [
          {
            id: 'audit' as TabType,
            label: 'ئەرشیفی هەموو چالاکییەکان',
            icon: History,
            badge: null,
            badgeColor: '',
          },
        ]
      : []),
    {
      id: 'settings' as TabType,
      label: 'ڕێکخستنەکان',
      icon: Settings,
      badge: null,
      badgeColor: '',
    },
  ];

  const handleSelect = (tab: TabType) => {
    onSelectTab(tab);
    onCloseMobile?.();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-black/65 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`fixed lg:static inset-y-0 right-0 w-72 lg:w-64 bg-slate-900 border-l border-slate-800 text-slate-100 flex flex-col h-[100dvh] select-none shadow-2xl shrink-0 z-50 lg:z-30 transition-transform duration-200 ${
          isOpenMobile ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none lg:translate-x-0 lg:pointer-events-auto'
        }`}
      >
      {/* ناوی دوکان و لۆگۆ بە ستایلی پڕۆفیشناڵ */}
      <div className="p-4 border-b border-slate-800/80 flex items-center justify-between gap-2 bg-slate-950/70">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center text-white font-black text-sm shadow-lg shadow-indigo-600/30 border border-indigo-400/30 shrink-0">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="overflow-hidden text-right">
            <h1 className="font-black text-sm text-white truncate leading-tight">
              دوکانی مۆبایلی روئیا
            </h1>
            <p className="text-[11px] text-indigo-400 font-semibold mt-0.5">
              سیستەمی پێشکەوتووی POS
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl shrink-0"
          title="داخستن"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* لیستی بەشەکان */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between px-3 py-3 lg:py-2.5 rounded-xl text-xs font-bold transition-all text-right ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge !== null && (
                <span className={`px-2 py-0.5 text-[10px] rounded-full ${item.badge === 'F2' ? 'hidden lg:inline-block' : ''} ${item.badgeColor}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
        {/* بەستەری ڕاستەوخۆ بۆ فرۆشگای ئۆنڵاینی کڕیاران */}
        <div className="pt-2 mt-2 border-t border-slate-800/80">
          <a
            href="/shop"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/25 transition-all"
          >
            <div className="flex items-center gap-2.5">
              <Store className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>فرۆشگای ئۆنڵاینی کڕیاران</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 opacity-75" />
          </a>
        </div>
      </nav>

      {/* کارتی ئاگاداری قیستەکان یان کەمی کۆگا لە خوارەوە */}
      {(lowStockCount > 0 || overdueInstallmentsCount > 0) && (
        <div className="mx-3 mb-2 p-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-xs space-y-1.5">
          {overdueInstallmentsCount > 0 && (
            <div 
              onClick={() => handleSelect('installments')}
              className="flex items-center justify-between text-rose-400 cursor-pointer hover:underline"
            >
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>قیستی دواکەوتوو:</span>
              </span>
              <b className="bg-rose-500/20 px-1.5 py-0.5 rounded text-[10px]">{overdueInstallmentsCount}</b>
            </div>
          )}
          {lowStockCount > 0 && (
            <div 
              onClick={() => handleSelect('inventory')}
              className="flex items-center justify-between text-amber-400 cursor-pointer hover:underline"
            >
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>کەمی کۆگا:</span>
              </span>
              <b className="bg-amber-500/20 px-1.5 py-0.5 rounded text-[10px]">{lowStockCount}</b>
            </div>
          )}
        </div>
      )}

      {/* کارتی بەکارهێنەر و دەرچوون لە خوارەوە */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/90 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold">
            <UserIcon className="w-4 h-4" />
          </div>
          <div className="text-right">
            <div className="font-bold text-slate-200">{user?.name}</div>
            <div className="text-[10px] text-slate-500">
              {user?.role === 'admin' ? 'بەڕێوەبەری سەرەکی' : 'کاشێری دوکان'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="p-2.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
          title="دەرچوون لە سیستەم"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
    </>
  );
};
