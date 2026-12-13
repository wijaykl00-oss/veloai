import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  Activity,
  LogOut,
  RefreshCw,
  Lock,
  Mail,
  Menu,
  X,
  AlertTriangle,
  Users,
  Award,
} from 'lucide-react';
import { Order, ResellerApplication } from '../types';
import { AdminTransactionMonitor, AdminTransactionStats } from './admin/AdminTransactionMonitor';
import { AdminResellerManager, AdminResellerStats } from './admin/AdminResellerManager';

const ADMIN_TOKEN_STORAGE_KEY = 'buybits_admin_session_token';

interface AdminUser {
  id: string;
  username: string;
  email?: string;
  role: 'ADMIN';
}

const DEFAULT_STATS: AdminTransactionStats = {
  totalPaidTransactions: 0,
  totalPaidRevenueIdr: 0,
  pendingTransactions: 0,
  failedTransactions: 0,
};

const DEFAULT_RESELLER_STATS: AdminResellerStats = {
  total: 0,
  pending: 0,
  approved: 0,
  rejected: 0,
  activeResellers: 0,
};

export const AdminDashboardPage: React.FC = () => {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeAdminTab, setActiveAdminTab] = useState<'ORDERS' | 'RESELLERS'>('ORDERS');

  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<AdminTransactionStats>(DEFAULT_STATS);
  const [resellerApplications, setResellerApplications] = useState<ResellerApplication[]>([]);
  const [resellerStats, setResellerStats] = useState<AdminResellerStats>(DEFAULT_RESELLER_STATS);
  const [resellersLoading, setResellersLoading] = useState(false);
  const [visitorCount, setVisitorCount] = useState<number>(0);
  const [storageMode, setStorageMode] = useState<'REMOTE_KV' | 'LOCAL_DISK' | 'EPHEMERAL_TMP' | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [dataError, setDataError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const inFlightOrdersRef = useRef(false);

  const getAuthHeaders = (): HeadersInit => {
    const token =
      typeof sessionStorage !== 'undefined'
        ? sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)
        : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const clearSession = useCallback(() => {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
    setAdminUser(null);
    setOrders([]);
    setStats(DEFAULT_STATS);
    setResellerApplications([]);
    setResellerStats(DEFAULT_RESELLER_STATS);
    setVisitorCount(0);
  }, []);

  const requestAdminJson = useCallback(
    async <T = any>(url: string, init: RequestInit = {}): Promise<T | null> => {
      const res = await fetch(url, {
        ...init,
        headers: {
          ...getAuthHeaders(),
          ...(init.headers || {}),
        },
        credentials: 'include',
      });

      if (res.status === 401 || res.status === 403) {
        clearSession();
        return null;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Permintaan admin gagal diproses.');
      }
      return data as T;
    },
    [clearSession]
  );

  const verifySession = useCallback(async () => {
    setAuthChecking(true);
    try {
      const res = await fetch('/api/admin/me', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.admin?.role === 'ADMIN') {
          setAdminUser(data.admin);
          return;
        }
      }
      setAdminUser(null);
    } catch {
      setAdminUser(null);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    if (!adminUser || inFlightOrdersRef.current) return;
    inFlightOrdersRef.current = true;
    setOrdersLoading(true);
    setDataError(null);
    try {
      const data = await requestAdminJson<{
        orders: Order[];
        stats?: Partial<AdminTransactionStats>;
        visitorCount?: number;
        storageMode?: 'REMOTE_KV' | 'LOCAL_DISK' | 'EPHEMERAL_TMP';
      }>('/api/admin/orders');
      if (!data) return;

      setOrders(Array.isArray(data.orders) ? data.orders : []);
      if (typeof data.visitorCount === 'number') {
        setVisitorCount(data.visitorCount);
      }
      if (data.storageMode) {
        setStorageMode(data.storageMode);
      }
      if (data.stats) {
        setStats({
          totalPaidTransactions: data.stats.totalPaidTransactions ?? 0,
          totalPaidRevenueIdr: data.stats.totalPaidRevenueIdr ?? 0,
          pendingTransactions: data.stats.pendingTransactions ?? 0,
          failedTransactions: data.stats.failedTransactions ?? 0,
        });
      }
    } catch (err: any) {
      setDataError(err?.message || 'Gagal memuat data transaksi.');
    } finally {
      inFlightOrdersRef.current = false;
      setOrdersLoading(false);
    }
  }, [adminUser, requestAdminJson]);

  const fetchResellers = useCallback(async () => {
    if (!adminUser) return;
    setResellersLoading(true);
    try {
      const data = await requestAdminJson<{
        applications?: ResellerApplication[];
        stats?: Partial<AdminResellerStats>;
      }>('/api/admin/resellers');
      if (!data) return;
      setResellerApplications(Array.isArray(data.applications) ? data.applications : []);
      if (data.stats) {
        setResellerStats({
          total: data.stats.total ?? 0,
          pending: data.stats.pending ?? 0,
          approved: data.stats.approved ?? 0,
          rejected: data.stats.rejected ?? 0,
          activeResellers: data.stats.activeResellers ?? 0,
        });
      }
    } catch (err: any) {
      setDataError(err?.message || 'Gagal memuat data pengajuan reseller.');
    } finally {
      setResellersLoading(false);
    }
  }, [adminUser, requestAdminJson]);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  useEffect(() => {
    if (!adminUser) return;
    fetchOrders();
    fetchResellers();

    const timer = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        fetchOrders();
        fetchResellers();
      }
    }, 5000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchOrders();
        fetchResellers();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [adminUser, fetchOrders, fetchResellers]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Login admin gagal.');
      }
      if (data.token && typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, data.token);
      }
      setAdminUser(data.admin);
      setPassword('');
    } catch (err: any) {
      setLoginError(err?.message || 'Gagal login ke Admin Dashboard.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // ignore network error on logout
    }
    clearSession();
    setFeedback(null);
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: 'PAID' | 'FAILED',
    reason?: string
  ) => {
    setFeedback(null);
    try {
      const data = await requestAdminJson<{ message?: string }>(
        `/api/admin/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, reason }),
        }
      );
      if (!data) return;
      setFeedback({
        type: 'success',
        message: data.message || `Status transaksi diperbarui ke ${status}.`,
      });
      await fetchOrders();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Gagal memperbarui status transaksi.',
      });
      await fetchOrders();
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setFeedback(null);
    try {
      const data = await requestAdminJson<{ message?: string }>(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: 'DELETE',
        }
      );
      if (!data) return;
      setFeedback({
        type: 'success',
        message: data.message || 'Riwayat transaksi berhasil dihapus.',
      });
      await fetchOrders();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Gagal menghapus riwayat transaksi.',
      });
      await fetchOrders();
    }
  };

  const handlePurgeOrders = async () => {
    setFeedback(null);
    try {
      const data = await requestAdminJson<{ message?: string }>('/api/admin/orders/purge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: 'PULIHKAN_RIWAYAT_BERSIH' }),
      });
      if (!data) return;
      setFeedback({
        type: 'success',
        message: data.message || 'Riwayat transaksi berhasil dibersihkan.',
      });
      await fetchOrders();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Gagal membersihkan riwayat transaksi.',
      });
      await fetchOrders();
    }
  };

  const handleApproveReseller = async (applicationId: string) => {
    setFeedback(null);
    try {
      const data = await requestAdminJson<{ message?: string }>(
        `/api/admin/resellers/${encodeURIComponent(applicationId)}/approve`,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) }
      );
      if (!data) return;
      setFeedback({ type: 'success', message: data.message || 'Pengajuan reseller disetujui.' });
      await fetchResellers();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Gagal menyetujui pengajuan reseller.' });
      await fetchResellers();
    }
  };

  const handleRejectReseller = async (applicationId: string, reason?: string) => {
    setFeedback(null);
    try {
      const data = await requestAdminJson<{ message?: string }>(
        `/api/admin/resellers/${encodeURIComponent(applicationId)}/reject`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        }
      );
      if (!data) return;
      setFeedback({ type: 'success', message: data.message || 'Pengajuan reseller ditolak.' });
      await fetchResellers();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Gagal menolak pengajuan reseller.' });
      await fetchResellers();
    }
  };

  const handleRevokeReseller = async (applicationId: string, reason?: string) => {
    setFeedback(null);
    try {
      const data = await requestAdminJson<{ message?: string }>(
        `/api/admin/resellers/${encodeURIComponent(applicationId)}/revoke`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        }
      );
      if (!data) return;
      setFeedback({ type: 'success', message: data.message || 'Status reseller berhasil dicabut.' });
      await fetchResellers();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err?.message || 'Gagal mencabut status reseller.' });
      await fetchResellers();
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 shadow-sm rounded-2xl p-8 text-center">
          <RefreshCw className="w-7 h-7 animate-spin mx-auto text-slate-700 mb-3" />
          <p className="text-sm font-semibold text-slate-700">Memeriksa sesi admin...</p>
        </div>
      </div>
    );
  }

  // AUTH LOGIN SCREEN
  if (!adminUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 shadow-lg rounded-2xl p-7 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Admin Dashboard</h1>
              <p className="text-xs text-slate-500">Masuk untuk mengelola dan menerima pesanan</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Admin
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full pl-9 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
            </div>

            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-medium text-rose-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {isLoggingIn ? 'Memverifikasi...' : 'Login Admin'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center">
            <a href="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
              &larr; Kembali ke Website
            </a>
          </div>
        </div>
      </div>
    );
  }

  // AUTHENTICATED ADMIN DASHBOARD (SIDEBAR HANYA: Monitoring Transaksi, Edit Data Produk, Logout)
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Mobile Header */}
      <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-slate-900 text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="font-bold text-sm text-slate-900">Admin Panel</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen((v) => !v)}
          className="p-2 rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
          aria-label="Toggle Menu"
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar (STRICTLY 3 items: Monitoring Transaksi, Edit Data Produk, Logout) */}
      <aside
        className={`${
          mobileSidebarOpen ? 'flex' : 'hidden'
        } lg:flex flex-col justify-between w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 lg:min-h-screen shrink-0`}
      >
        <div className="space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-900 truncate">Admin Dashboard</div>
              <div className="text-xs text-slate-500 truncate">
                {adminUser.email || `@${adminUser.username}`}
              </div>
            </div>
          </div>

          <nav className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveAdminTab('ORDERS');
                setMobileSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                activeAdminTab === 'ORDERS'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Activity className="w-4 h-4 shrink-0" />
              <span>Kelola &amp; Accept Order</span>
            </button>

            <button
              type="button"
              id="admin-tab-resellers"
              onClick={() => {
                setActiveAdminTab('RESELLERS');
                setMobileSidebarOpen(false);
                fetchResellers();
              }}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                activeAdminTab === 'RESELLERS'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-3">
                <Award className="w-4 h-4 shrink-0" />
                <span>Manajemen Reseller</span>
              </span>
              {resellerStats.pending > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-950">
                  {resellerStats.pending}
                </span>
              )}
            </button>
          </nav>
        </div>

        <div className="pt-6 mt-6 border-t border-slate-100">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-5">
        {feedback && (
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-sm font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span>{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="p-1 hover:bg-black/5 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {dataError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm font-medium text-rose-800">
            {dataError}
          </div>
        )}

        {storageMode === 'EPHEMERAL_TMP' && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs sm:text-sm font-medium text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <b>Penyimpanan Serverless Sementara (/tmp):</b> Hubungkan{' '}
              <code className="font-mono bg-amber-100 px-1 rounded">UPSTASH_REDIS_REST_URL</code>{' '}
              &amp;{' '}
              <code className="font-mono bg-amber-100 px-1 rounded">UPSTASH_REDIS_REST_TOKEN</code>{' '}
              (atau Vercel KV) pada Environment Variables Vercel agar transaksi &amp; persetujuan admin tersimpan permanen lintas cold-start.
            </div>
          </div>
        )}

        {activeAdminTab === 'ORDERS' ? (
          <AdminTransactionMonitor
            orders={orders}
            stats={stats}
            isLoading={ordersLoading}
            onRefresh={fetchOrders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onDeleteOrder={handleDeleteOrder}
            onPurgeAllOrders={handlePurgeOrders}
          />
        ) : (
          <AdminResellerManager
            applications={resellerApplications}
            stats={resellerStats}
            isLoading={resellersLoading}
            onRefresh={fetchResellers}
            onApprove={handleApproveReseller}
            onReject={handleRejectReseller}
            onRevoke={handleRevokeReseller}
          />
        )}
      </main>

      {/* Bottom-Right Minimal Visitor Counter Badge (User Icon + Count Only) */}
      <div
        title="Total pengunjung website"
        aria-label={`Total pengunjung website: ${visitorCount}`}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur border border-slate-200 shadow-sm px-3.5 py-2 text-slate-800 select-none"
      >
        <Users className="w-4 h-4 text-slate-600 shrink-0" />
        <span className="text-sm font-bold tabular-nums leading-none">
          {visitorCount.toLocaleString('id-ID')}
        </span>
      </div>
    </div>
  );
};
