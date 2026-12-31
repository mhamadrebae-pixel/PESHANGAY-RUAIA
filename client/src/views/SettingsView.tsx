import React, { useState, useEffect } from 'react';
import { Settings, User } from '../types';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  Settings as SettingsIcon,
  Save,
  UserPlus,
  Shield,
  Check,
  Database,
  Download,
  HardDrive,
  KeyRound,
  Power,
  Cloud,
  RefreshCw,
} from 'lucide-react';

interface SettingsViewProps {
  onSettingsSaved?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onSettingsSaved }) => {
  const { user, isAdmin } = useAuth();
  const [settings, setSettings] = useState<Settings>({
    shop_name: 'روئیا - مۆبایل و پێداویستی',
    shop_phone_1: '0750 000 0000',
    shop_phone_2: '0770 000 0000',
    shop_address: 'کوردستان، ناوبازاڕ',
    shop_location_url: 'https://maps.app.goo.gl/1MstcfB8gqHTc9xS7',
    exchange_rate: '153000',
    receipt_footer_note: 'سوپاس بۆ سەردانەکەتان.',
    installment_terms: 'مەرجەکانی گرێبەستی قیست.',
  });

  const [users, setUsers] = useState<User[]>([]);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [backupBusy, setBackupBusy] = useState(false);
  const [cloudStatus, setCloudStatus] = useState<{ enabled: boolean; lastSyncAt: string | null; lastError: string | null } | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);

  // فۆرمی گۆڕینی تێپەڕەوشەی خۆت
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // فۆرمی زیادکردنی بەکارهێنەر
  const [newUserName, setNewUserName] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'cashier' | 'admin'>('cashier');
  const [newUserPhone, setNewUserPhone] = useState('');

  const showSuccess = (msg: string) => {
    setSavedMessage(msg);
    setTimeout(() => setSavedMessage(null), 4000);
  };

  useEffect(() => {
    loadSettingsData();
  }, []);

  async function loadSettingsData() {
    try {
      const [setRes, usersRes, cloudRes] = await Promise.all([
        api.getSettings(),
        isAdmin ? api.getUsers() : Promise.resolve({ success: false, users: [] }),
        api.getCloudStatus().catch(() => ({ success: false, cloud: null })),
      ]);

      if (setRes.success && setRes.settings) {
        setSettings((prev) => ({ ...prev, ...setRes.settings }));
      }
      if (usersRes.success && usersRes.users) {
        setUsers(usersRes.users);
      }
      if (cloudRes.success && cloudRes.cloud) {
        setCloudStatus(cloudRes.cloud);
      }
    } catch (err) {
      console.error(err);
    }
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateSettings(settings);
      onSettingsSaved?.();
      showSuccess('ڕێکخستنەکانی دوکان بە سەرکەوتوویی پاشەکەوت کران.');
    } catch (err: any) {
      alert(err.message || 'هەڵە لە پاشەکەوتکردنی ڕێکخستنەکان');
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      alert('تێپەڕەوشە نوێیەکە و دووبارەکردنەوەکەی یەک ناگرنەوە.');
      return;
    }
    try {
      const res = await api.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      if (res.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        showSuccess('تێپەڕەوشەکەت بە سەرکەوتوویی گۆڕدرا.');
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە گۆڕینی تێپەڕەوشە');
    }
  };

  const handleLocalBackup = async () => {
    setBackupBusy(true);
    try {
      const res = await api.createLocalBackup();
      if (res.success) {
        showSuccess(res.message);
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە دروستکردنی باکئەپ');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleDownloadBackup = async () => {
    setBackupBusy(true);
    try {
      await api.downloadBackup();
      showSuccess('فایلی باکئەپ بە سەرکەوتوویی دابەزێنرا.');
    } catch (err: any) {
      alert(err.message || 'هەڵە لە دابەزاندنی باکئەپ');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleManualCloudSync = async () => {
    setSyncingCloud(true);
    try {
      const res = await api.triggerCloudSync();
      if (res.success) {
        if (res.cloud) setCloudStatus(res.cloud);
        showSuccess(res.message);
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە هاوکاتکردنی کڵاود');
    } finally {
      setSyncingCloud(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserUsername || !newUserPassword) return;

    try {
      const res = await api.createUser({
        name: newUserName,
        username: newUserUsername,
        password: newUserPassword,
        role: newUserRole,
        phone: newUserPhone,
      });

      if (res.success) {
        setNewUserName('');
        setNewUserUsername('');
        setNewUserPassword('');
        setNewUserPhone('');
        loadSettingsData();
        showSuccess('بەکارهێنەری نوێ بە سەرکەوتوویی زیادکرا.');
      }
    } catch (err: any) {
      alert(err.message || 'هەڵە لە دروستکردنی بەکارهێنەر');
    }
  };

  const handleToggleUserActive = async (target: User) => {
    const nextActive = target.is_active === 0 ? 1 : 0;
    try {
      await api.updateUser(target.id, { is_active: nextActive });
      loadSettingsData();
      showSuccess(nextActive ? `هەژماری (${target.name}) چالاککرایەوە.` : `هەژماری (${target.name}) ناچالاککرا.`);
    } catch (err: any) {
      alert(err.message || 'هەڵە لە گۆڕینی دۆخی کارمەند');
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-5 sm:space-y-6 bg-slate-950 text-slate-100 max-w-5xl mx-auto w-full">
      <div className="pb-2 border-b border-slate-800">
        <h2 className="text-lg sm:text-xl font-black text-white">ڕێکخستنە گشتییەکان، باکئەپ و بەکارهێنەران</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          ناونیشانی فەرمی دوکانی روئیا، نرخی دۆلار، پاراستنی داتابەیس، گۆڕینی تێپەڕەوشە و دەسەڵاتەکان
        </p>
      </div>

      {savedMessage && (
        <div className="p-3 bg-emerald-500/20 border border-emerald-500/40 rounded-xl text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{savedMessage}</span>
        </div>
      )}

      {/* بەشی پاراستنی داتابەیس و باکئەپ (تەنها بۆ ئەدمین) */}
      {isAdmin && (
        <div className="bg-gradient-to-l from-indigo-950/60 to-slate-900 border border-indigo-500/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-400 shrink-0" />
              <span>پاراستن و باکئەپی تەواوی داتابەیس (WAL-Safe Backup)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              ڕۆژانە بە یەک کلیک کۆپییەکی سەلامەت لە هەموو فرۆشتن، قیست، قەرز، کۆگا و ئەرشیف بگرە و لەسەر فلاش یان Google Drive بیپارێزە.
            </p>
          </div>
          <div className="w-full sm:w-auto grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
            {cloudStatus?.enabled && (
              <button
                type="button"
                disabled={syncingCloud}
                onClick={handleManualCloudSync}
                className="px-3.5 py-2.5 sm:py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-sky-600/20"
              >
                {syncingCloud ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                <span>هاوکاتکردن لەگەڵ کڵاود</span>
              </button>
            )}
            <button
              type="button"
              disabled={backupBusy}
              onClick={handleLocalBackup}
              className="px-3.5 py-2.5 sm:py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <HardDrive className="w-4 h-4 text-amber-400" />
              <span>پاشەکەوت لە فۆڵدەر</span>
            </button>
            <button
              type="button"
              disabled={backupBusy}
              onClick={handleDownloadBackup}
              className="px-4 py-2.5 sm:py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-lg shadow-emerald-600/20"
            >
              <Download className="w-4 h-4" />
              <span>دابەزاندنی فایل (.db)</span>
            </button>
          </div>
        </div>
      )}

      {/* کارتی دۆخی Upstash Cloud Sync */}
      {isAdmin && cloudStatus && (
        <div className={`p-3.5 rounded-2xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
          cloudStatus.enabled
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-slate-900 border-slate-800 text-slate-400'
        }`}>
          <div className="flex items-start sm:items-center gap-2">
            <Cloud className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${cloudStatus.enabled ? 'text-emerald-400' : 'text-slate-500'}`} />
            <span>
              {cloudStatus.enabled
                ? 'پەیوەستە بە Upstash Redis Cloud — هەموو داتاکان خۆکارانە لە کڵاود پارێزراون.'
                : 'دۆخی لۆکاڵ (ئۆفلاین): داتاکان لەسەر کۆمپیوتەرەکە پارێزراون. بۆ کڵاودی Render، کلیلەکانی UPSTASH_REDIS_REST_URL و UPSTASH_REDIS_REST_TOKEN زیاد بکە.'}
            </span>
          </div>
          {cloudStatus.lastSyncAt && (
            <span className="font-mono text-[11px] ltr-num text-emerald-400">
              کۆتا هاوکاتکردن: {cloudStatus.lastSyncAt.slice(0, 19).replace('T', ' ')}
            </span>
          )}
        </div>
      )}

      {/* ڕێکخستنی زانیاری دوکان */}
      {isAdmin && (
        <form onSubmit={handleSaveSettings} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <SettingsIcon className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>زانیاری فەرمی دوکان (بۆ سەر پسوولە و گرێبەست)</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">ناوی فەرمی دوکان:</label>
              <input
                type="text"
                required
                value={settings.shop_name}
                onChange={(e) => setSettings({ ...settings, shop_name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">
                نرخی <span className="font-mono ltr-num">$100</span> بە دینار (Exchange Rate):
              </label>
              <input
                type="number"
                required
                value={settings.exchange_rate}
                onChange={(e) => setSettings({ ...settings, exchange_rate: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 font-mono text-emerald-400 font-bold"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">ژمارەی تەلەفۆنی سەرەکی:</label>
              <input
                type="text"
                dir="ltr"
                value={settings.shop_phone_1}
                onChange={(e) => setSettings({ ...settings, shop_phone_1: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-right font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">ژمارەی تەلەفۆنی دووەم:</label>
              <input
                type="text"
                dir="ltr"
                value={settings.shop_phone_2}
                onChange={(e) => setSettings({ ...settings, shop_phone_2: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white text-right font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-slate-300 font-medium mb-1">ناونیشانی دوکان:</label>
              <input
                type="text"
                value={settings.shop_address}
                onChange={(e) => setSettings({ ...settings, shop_address: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-slate-300 font-medium mb-1">لینکی لۆکەیشنی دوکان لە Google Maps</label>
              <input
                type="url"
                dir="ltr"
                value={settings.shop_location_url || ''}
                onChange={(e) => setSettings({ ...settings, shop_location_url: e.target.value })}
                placeholder="https://maps.app.goo.gl/..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white font-mono text-left"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-slate-300 font-medium mb-1">تێبینی ژێرەوەی پسوولەی فرۆشتن:</label>
              <textarea
                rows={2}
                value={settings.receipt_footer_note}
                onChange={(e) => setSettings({ ...settings, receipt_footer_note: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white leading-relaxed"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-slate-300 font-medium mb-1">مەرجە یاساییەکانی گرێبەستی قیست:</label>
              <textarea
                rows={4}
                value={settings.installment_terms}
                onChange={(e) => setSettings({ ...settings, installment_terms: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-white leading-relaxed"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-800">
            <button
              type="submit"
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>پاشەکەوتکردنی ڕێکخستنەکان</span>
            </button>
          </div>
        </form>
      )}

      {/* گۆڕینی تێپەڕەوشەی بەکارهێنەری ئێستا */}
      <form onSubmit={handleChangeOwnPassword} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
          <span>گۆڕینی تێپەڕەوشەی هەژمارەکەت ({user?.username})</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-slate-300 mb-1">تێپەڕەوشەی ئێستا:</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">تێپەڕەوشەی نوێ:</label>
            <input
              type="password"
              required
              minLength={4}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">دووبارەکردنەوەی نوێ:</label>
            <input
              type="password"
              required
              minLength={4}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-white font-mono"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl font-bold transition-colors"
            >
              گۆڕینی تێپەڕەوشە
            </button>
          </div>
        </div>
      </form>

      {/* بەڕێوەبردنی کارمەند و کاشێر (تەنها بۆ ئەدمین) */}
      {isAdmin && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-sky-400 shrink-0" />
            <span>کارمەندەکان و بەکارهێنەرانی سیستەم</span>
          </h3>

          <form onSubmit={handleCreateUser} className="p-4 bg-slate-950 border border-slate-800 rounded-xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">ناوی تەواوی کارمەند:</label>
              <input
                type="text"
                required
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="بۆ نموونە: دیار محمد"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">ناوی بەکارهێنەر (Username)</label>
              <input
                type="text"
                required
                dir="ltr"
                value={newUserUsername}
                onChange={(e) => setNewUserUsername(e.target.value)}
                placeholder="diyar_cashier"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 text-white text-left font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">تێپەڕەوشە (Password)</label>
              <input
                type="password"
                required
                minLength={4}
                dir="ltr"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 text-white text-left font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">دەسەڵات (Role)</label>
              <select
                value={newUserRole}
                onChange={(e) => setNewUserRole(e.target.value as any)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 text-white"
              >
                <option value="cashier">کاشێر (فرۆشتن و قیست)</option>
                <option value="admin">بەڕێوەبەر (دەسەڵاتی تەواو)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">ژمارەی مۆبایل</label>
              <input
                type="text"
                dir="ltr"
                value={newUserPhone}
                onChange={(e) => setNewUserPhone(e.target.value)}
                placeholder="0750 000 0000"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 sm:p-2 text-white text-left font-mono"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>زیادکردنی کارمەند</span>
              </button>
            </div>
          </form>

          {/* لیستی بەکارهێنەران */}
          <div className="space-y-2">
            {users.map((u) => (
              <div
                key={u.id}
                className={`p-3 bg-slate-950 border border-slate-800/80 rounded-xl flex items-center justify-between gap-2 text-xs ${
                  u.is_active === 0 ? 'opacity-50' : ''
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-white">{u.name}</span>
                    <span className="font-mono text-slate-400 text-[11px] ltr-num">({u.username})</span>
                  </div>
                  {u.phone && (
                    <div className="font-mono text-slate-500 text-[11px] ltr-num text-right">{u.phone}</div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    u.role === 'admin' ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-800 text-slate-300'
                  }`}>
                    {u.role === 'admin' ? 'بەڕێوەبەر' : 'کاشێر'}
                  </span>
                  {u.id !== user?.id && (
                    <button
                      type="button"
                      onClick={() => handleToggleUserActive(u)}
                      className={`px-2.5 py-1.5 sm:py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors ${
                        u.is_active === 0
                          ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                          : 'bg-rose-500/15 text-rose-400 hover:bg-rose-500/25'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{u.is_active === 0 ? 'چالاککردنەوە' : 'ڕاگرتن'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
