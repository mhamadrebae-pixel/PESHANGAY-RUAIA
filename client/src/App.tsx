import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TabType } from './types';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ScanModal } from './components/ScanModal';
import { ReceiptModal } from './components/ReceiptModal';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { POSView } from './views/POSView';
import { SalesView } from './views/SalesView';
import { InventoryView } from './views/InventoryView';
import { InstallmentsView } from './views/InstallmentsView';
import { DebtsView } from './views/DebtsView';
import { CustomersView } from './views/CustomersView';
import { SuppliersView } from './views/SuppliersView';
import { ExpensesView } from './views/ExpensesView';
import { AuditView } from './views/AuditView';
import { SettingsView } from './views/SettingsView';
import { ShopView } from './shop/ShopView';
import { api } from './api/client';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  CalendarCheck,
  Menu,
} from 'lucide-react';

const MainLayout: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');

  // ئامارەکان بۆ هیدەر و سایبار
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [settingsVersion, setSettingsVersion] = useState<number>(0);

  // مۆداڵەکانی سەرەکی
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [pendingScannedItem, setPendingScannedItem] = useState<{ item: any; type: 'phone' | 'accessory' } | null>(null);
  const [receiptData, setReceiptData] = useState<any>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // بارکردنی ئامارەکان
  const loadStats = async () => {
    try {
      const res = await api.getDashboardStats();
      if (res.success) {
        setDashboardStats(res.stats);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (user) {
      loadStats();
    }
  }, [user, activeTab]);

  // دڵنیابوون لە داخراوبوونی مینیوی مۆبایل لە کاتی چوونەژوورەوە
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [user]);

  // شۆرتکاتی کیبۆرد (F2 بۆ کردنەوەی سکانەر)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        setIsScanModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
        چاوەڕوانبە...
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const handleSaleComplete = (fullSaleData: any) => {
    setReceiptData(fullSaleData);
    setIsReceiptModalOpen(true);
    loadStats();
  };

  const handleViewReceiptById = async (saleId: number) => {
    try {
      const res = await api.getSale(saleId);
      if (res.success) {
        setReceiptData(res);
        setIsReceiptModalOpen(true);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const mobileQuickTabs: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'داشبۆرد', icon: LayoutDashboard },
    { id: 'pos', label: 'فرۆشتن', icon: ShoppingCart },
    { id: 'inventory', label: 'کۆگا', icon: Package },
    { id: 'installments', label: 'قیست', icon: CalendarCheck },
  ];

  return (
    <div className="print-root-shell flex h-[100dvh] w-full overflow-hidden bg-slate-950 font-sans text-slate-100 antialiased">
      {/* سایباری سەرەکی (لە مۆبایل وەک Drawer دەکرێتەوە، لە کۆمپیوتەر جێگیرە) */}
      <div className="no-print contents">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={(tab) => setActiveTab(tab)}
          lowStockCount={dashboardStats?.lowStockCount || 0}
          overdueInstallmentsCount={dashboardStats?.overdueInstallmentsCount || 0}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />
      </div>

      {/* ناوەڕۆکی سەرەکی */}
      <div className="no-print flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* هێڵی سەرەوە (Header) */}
        <Header
          onOpenScanModal={() => setIsScanModalOpen(true)}
          onNavigateTab={(tab) => setActiveTab(tab)}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          onExchangeRateChanged={() => setSettingsVersion((v) => v + 1)}
          settingsVersion={settingsVersion}
          stats={dashboardStats}
        />

        {/* شاشەی چالاک */}
        <main className="flex-1 flex overflow-hidden relative min-h-0">
          {activeTab === 'dashboard' && (
            <DashboardView
              onNavigateTab={(tab) => setActiveTab(tab)}
              onViewReceipt={handleViewReceiptById}
            />
          )}

          {activeTab === 'pos' && (
            <POSView
              onSaleComplete={handleSaleComplete}
              onNavigateTab={(tab) => setActiveTab(tab)}
              pendingScannedItem={pendingScannedItem}
              onConsumedScannedItem={() => setPendingScannedItem(null)}
              settingsVersion={settingsVersion}
            />
          )}

          {activeTab === 'sales' && (
            <SalesView
              onViewReceipt={handleViewReceiptById}
              onSaleUpdated={loadStats}
            />
          )}

          {activeTab === 'inventory' && <InventoryView />}

          {activeTab === 'installments' && (
            <InstallmentsView onViewReceipt={handleViewReceiptById} />
          )}

          {activeTab === 'debts' && (
            <DebtsView onViewReceipt={handleViewReceiptById} />
          )}

          {activeTab === 'customers' && <CustomersView />}

          {activeTab === 'suppliers' && <SuppliersView />}

          {activeTab === 'expenses' && <ExpensesView />}

          {activeTab === 'audit' && <AuditView />}

          {activeTab === 'settings' && (
            <SettingsView onSettingsSaved={() => setSettingsVersion((v) => v + 1)} />
          )}
        </main>

        {/* شریتی خوارەوەی خێرا تایبەت بە مۆبایل (Mobile Bottom Navigation) */}
        <nav className="lg:hidden h-14 bg-slate-900 border-t border-slate-800 grid grid-cols-5 shrink-0 z-20 px-1">
          {mobileQuickTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                  isActive ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-400 hover:text-slate-200 transition-colors"
          >
            <Menu className="w-5 h-5" />
            <span>زیاتر</span>
          </button>
        </nav>
      </div>

      {/* مۆداڵی سکانکردنی خێرای بارکۆد و IMEI */}
      <ScanModal
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        onAddToCart={(item, type) => {
          setPendingScannedItem({ item, type });
          setActiveTab('pos');
        }}
      />

      {/* مۆداڵی پسوولە و گرێبەستی چاپ */}
      <ReceiptModal
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
        data={receiptData}
      />
    </div>
  );
};

export default function App() {
  const isStorefront = typeof window !== 'undefined' && window.location.pathname.startsWith('/shop');
  if (isStorefront) {
    return <ShopView />;
  }

  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
