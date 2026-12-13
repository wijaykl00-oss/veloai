import React, { useState, useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  RefreshCw,
  ExternalLink,
  Landmark,
  Wallet,
  Mail,
  UserX,
  ShieldCheck,
} from 'lucide-react';
import { ResellerApplication } from '../../types';

export interface AdminResellerStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  activeResellers: number;
}

interface AdminResellerManagerProps {
  applications: ResellerApplication[];
  stats: AdminResellerStats;
  isLoading: boolean;
  onRefresh: () => void;
  onApprove: (applicationId: string) => Promise<void>;
  onReject: (applicationId: string, reason?: string) => Promise<void>;
  onRevoke: (applicationId: string, reason?: string) => Promise<void>;
}

function toSafeExternalUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '#';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('@')) return `https://t.me/${trimmed.slice(1)}`;
  return `https://${trimmed}`;
}

export const AdminResellerManager: React.FC<AdminResellerManagerProps> = ({
  applications,
  stats,
  isLoading,
  onRefresh,
  onApprove,
  onReject,
  onRevoke,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'pending' | 'approved' | 'rejected'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.ticket_code.toLowerCase().includes(q) ||
        item.nama.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.nama_bank_ewallet.toLowerCase().includes(q) ||
        item.nama_rekening.toLowerCase().includes(q) ||
        (item.alamat_usdt_bep20 || '').toLowerCase().includes(q) ||
        item.url_sosmed.toLowerCase().includes(q)
      );
    });
  }, [applications, statusFilter, searchQuery]);

  const handleAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Manajemen Pendaftaran Reseller
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Tinjau pengajuan reseller, ACC aktivasi diskon 20% (&gt; Rp 50.000), atau cabut status reseller.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500">Total Pengajuan</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{stats.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200 p-4">
          <div className="text-xs font-medium text-amber-700 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>Menunggu ACC</span>
          </div>
          <div className="text-2xl font-bold text-amber-800 mt-1 tabular-nums">{stats.pending}</div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200 p-4">
          <div className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" />
            <span>Reseller Aktif</span>
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
            {stats.activeResellers}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-rose-200 p-4">
          <div className="text-xs font-medium text-rose-700 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" />
            <span>Ditolak / Dicabut</span>
          </div>
          <div className="text-2xl font-bold text-rose-700 mt-1 tabular-nums">{stats.rejected}</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: `Semua (${stats.total})` },
              { id: 'pending', label: `Menunggu ACC (${stats.pending})` },
              { id: 'approved', label: `Disetujui (${stats.approved})` },
              { id: 'rejected', label: `Ditolak (${stats.rejected})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari tiket, nama, email, bank..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900/15"
          />
        </div>
      </div>

      {/* Applications List */}
      {filteredApplications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <Award className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">Belum ada pengajuan reseller</p>
          <p className="text-xs text-slate-500">
            Pengajuan dari halaman <code className="font-mono">/reseller</code> akan muncul otomatis di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredApplications.map((appItem) => {
            const isBusy = busyId === appItem.id;
            const isUserResellerActive = Boolean(appItem.user_is_reseller_approved);

            return (
              <div
                key={appItem.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
              >
                {/* Top Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                      {appItem.ticket_code}
                    </span>
                    <span className="text-sm font-bold text-slate-900">{appItem.nama}</span>
                    {appItem.status === 'pending' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        <Clock className="w-3 h-3" />
                        <span>Menunggu ACC Admin</span>
                      </span>
                    )}
                    {appItem.status === 'approved' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Disetujui</span>
                      </span>
                    )}
                    {appItem.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                        <XCircle className="w-3 h-3" />
                        <span>{appItem.revoked_at ? 'Dicabut' : 'Ditolak'}</span>
                      </span>
                    )}

                    {isUserResellerActive && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-600 text-white">
                        <ShieldCheck className="w-3 h-3" />
                        <span>AKUN RESELLER AKTIF (-20%)</span>
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(appItem.created_at).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      <span>Akun Terdaftar</span>
                    </div>
                    <div className="font-semibold text-slate-900 break-all">{appItem.email}</div>
                    <div className="text-[10px] text-slate-500 font-mono">ID: {appItem.user_id}</div>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Landmark className="w-3 h-3" />
                      <span>Rekening Pencairan</span>
                    </div>
                    <div className="font-semibold text-slate-900">{appItem.nama_bank_ewallet}</div>
                    <div className="text-slate-600">{appItem.nama_rekening}</div>
                    {appItem.alamat_usdt_bep20 && (
                      <div className="pt-1 mt-1 border-t border-slate-200/70 flex items-center gap-1 text-[11px] font-mono text-slate-700 break-all">
                        <Wallet className="w-3 h-3 text-amber-600 shrink-0" />
                        <span>{appItem.alamat_usdt_bep20}</span>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      URL Sosmed / Toko
                    </div>
                    <a
                      href={toSafeExternalUrl(appItem.url_sosmed)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium break-all"
                    >
                      <span>{appItem.url_sosmed}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    {appItem.admin_note && (
                      <div className="text-[11px] text-slate-500 pt-1">
                        Catatan: <span className="font-medium text-slate-700">{appItem.admin_note}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Inline Rejection Reason Input */}
                {rejectingId === appItem.id && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Alasan penolakan (opsional)..."
                      className="flex-1 px-3 py-2 text-xs bg-white border border-rose-200 rounded-lg text-slate-900 focus:outline-hidden"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleAction(appItem.id, async () => {
                            await onReject(appItem.id, rejectReason.trim() || undefined);
                            setRejectingId(null);
                            setRejectReason('');
                          })
                        }
                        className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        Konfirmasi Tolak
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason('');
                        }}
                        className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs font-semibold cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {(!isUserResellerActive || appItem.status !== 'approved') && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(appItem.id, () => onApprove(appItem.id))}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Memproses...' : 'Setujui (ACC)'}</span>
                    </button>
                  )}

                  {appItem.status === 'pending' && rejectingId !== appItem.id && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => {
                        setRejectingId(appItem.id);
                        setRejectReason('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Tolak</span>
                    </button>
                  )}

                  {isUserResellerActive && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleAction(appItem.id, () =>
                          onRevoke(appItem.id, 'Status reseller dicabut oleh admin.')
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Memproses...' : 'Cabut Status Reseller'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
