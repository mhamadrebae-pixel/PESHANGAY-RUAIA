import React, { useState } from 'react';
import { TabItem, TabType } from '../types';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  CalendarCheck, 
  CreditCard, 
  Users, 
  Receipt, 
  History, 
  Settings, 
  Plus, 
  X,
  FileText,
  Truck
} from 'lucide-react';

interface ChromeTabsProps {
  tabs: TabItem[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onAddTab: (type: TabType, title: string) => void;
}

const TAB_CONFIG: Record<TabType, { title: string; icon: React.ComponentType<{ className?: string }> }> = {
  dashboard: { title: 'داشبۆردی سەرەکی', icon: LayoutDashboard },
  pos: { title: 'فرۆشتن (کاش / قیست)', icon: ShoppingCart },
  sales: { title: 'پسوولە و فرۆشتنەکان', icon: FileText },
  inventory: { title: 'کۆگا و مۆبایلەکان', icon: Package },
  installments: { title: 'بەشی قیستەکان', icon: CalendarCheck },
  debts: { title: 'قەرزەکان', icon: CreditCard },
  customers: { title: 'کڕیاران و کەفیل', icon: Users },
  suppliers: { title: 'دابینکەران و کڕین', icon: Truck },
  expenses: { title: 'خەرجییەکان', icon: Receipt },
  audit: { title: 'ئەرشیفی چالاکییەکان', icon: History },
  settings: { title: 'ڕێکخستنەکان', icon: Settings },
};

export const ChromeTabs: React.FC<ChromeTabsProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onAddTab,
}) => {
  const [showAddMenu, setShowAddMenu] = useState(false);

  return (
    <div className="bg-slate-900 border-b border-slate-800/80 px-2 pt-2 flex items-center justify-between select-none">
      {/* ڕیزی تابەکان */}
      <div className="flex items-center space-x-reverse space-x-1.5 overflow-x-auto no-scrollbar flex-1 max-w-full">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          const config = TAB_CONFIG[tab.type] || { title: tab.title, icon: LayoutDashboard };
          const Icon = config.icon;

          return (
            <div
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`group relative flex items-center h-10 px-3.5 text-xs font-medium cursor-pointer rounded-t-xl transition-all duration-150 min-w-[130px] max-w-[220px] ${
                isActive
                  ? 'bg-slate-800 text-slate-100 shadow-sm border-t-2 border-indigo-500 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Icon className={`w-4 h-4 ml-2 shrink-0 ${isActive ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
              
              <span className="truncate flex-1 text-right">{tab.title}</span>

              {tab.closable && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  className="mr-1 p-0.5 rounded-full hover:bg-slate-700/80 hover:text-red-400 text-slate-500 opacity-60 group-hover:opacity-100 transition-opacity"
                  title="داخستنی ئەم تابە"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* کێشانی هێڵی جیاکەرەوەی تەنیشت بۆ تابە ناچالاکەکان */}
              {!isActive && (
                <span className="absolute left-0 top-2.5 bottom-2.5 w-[1px] bg-slate-800" />
              )}
            </div>
          );
        })}

        {/* دوگمەی زیادکردنی تابی نوێ (+) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
            title="کردنەوەی تابی نوێ"
          >
            <Plus className="w-4 h-4" />
          </button>

          {/* مێنیوی هەڵبژاردنی تابی نوێ */}
          {showAddMenu && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowAddMenu(false)} 
              />
              <div className="absolute top-full right-0 mt-1.5 w-56 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 py-1.5 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700/60 mb-1">
                  کردنەوە لە تابی نوێدا
                </div>
                {(Object.keys(TAB_CONFIG) as TabType[]).map((type) => {
                  const item = TAB_CONFIG[type];
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        onAddTab(type, item.title);
                        setShowAddMenu(false);
                      }}
                      className="w-full flex items-center px-3 py-2 text-xs text-slate-300 hover:text-white hover:bg-slate-700/70 transition-colors text-right"
                    >
                      <ItemIcon className="w-4 h-4 ml-2.5 text-slate-400" />
                      <span>{item.title}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
