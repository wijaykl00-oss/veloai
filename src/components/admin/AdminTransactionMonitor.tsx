import React, { useState, useMemo, useDeferredValue, useEffect } from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  Wallet,
  Search,
  RefreshCw,
  FileImage,
  Eye,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  History,
  ShoppingBag,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { Order } from '../../types';
import { formatIdr } from '../../data/products';
import { formatUsdt } from '../../services/currencyService';

export interface AdminTransactionStats {
  totalPaidTransactions: number;
  totalPaidRevenueIdr: number;
  pendingTransactions: number;
  failedTransactions: number;
}

interface AdminTransactionMonitorProps {
  orders: Order[];
  deletedOrders?: Order[];
  stats: AdminTransactionStats;
  isLoading: boolean;
  onRefresh: () => void;
  onUpdateOrderStatus: (orderId: string, status: 'PAID' | 'FAILED', reason?: string) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onPurgeAllOrders?: () => Promise<void>;
  onRestoreOrder?: (orderId: string) => Promise<void>;
  onRestoreAllPaidOrders?: () => Promise<void>;
}

function isSafeProofImageUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  return /^data:image\/(png|jpeg|jpg|webp|gif|bmp|avif|tiff|x-icon|heic|heif);base64,[a-zA-Z0-9+/=\s]+$/i.test(
    trimmed
  );
}

type StatusFilter = 'ALL' | 'PENDING' | 'PAID' | 'FAILED';

function normalizeDisplayStatus(status: Order['status']): 'PENDING' | 'PAID' | 'FAILED' {
  if (status === 'PAID' || status === 'FULFILLED') return 'PAID';
  if (status === 'FAILED' || status === 'REJECTED' || status === 'CANCELLED' || status === 'EXPIRED') {
    return 'FAILED';
  }
  return 'PENDING';
}

function parseTransactionDateTime(order: Order): { dateStr: string; timeStr: string } {
  const isoSource = order.createdAtIso || order.paymentProof?.uploadedAt;
  if (isoSource) {
    const dt = new Date(isoSource);
    if (!Number.isNaN(dt.getTime())) {
      return {
        dateStr: dt.toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        timeStr: dt.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };
    }
  }
  const raw = order.createdAt || '-';
  const parts = raw.split(/\s+pukul\s+/i);
  if (parts.length === 2) {
    return { dateStr: parts[0], timeStr: parts[1] };
  }
  return { dateStr: raw, timeStr: '-' };
}

function summarizeProducts(order: Order): string {
  if (!Array.isArray(order.items) || order.items.length === 0) return '-';
  return order.items
    .map((item) => {
      const name = item.product?.name || item.product?.id || 'Produk';
      const tier = item.selectedTier?.label ? ` (${item.selectedTier.label})` : '';
      const qty = item.quantity > 1 ? ` x${item.quantity}` : '';
      return `${name}${tier}${qty}`;
    })
    .join(', ');
}

function getCustomerSubmittedCode(order: Order): string | null {
  const explicitCode = order.customerCode || order.paymentProof?.customerCode;
  if (explicitCode && explicitCode.trim()) return explicitCode.trim();
  if (order.uniqueCode && order.uniqueCode > 0) return String(order.uniqueCode);
  return null;
}

export const AdminTransactionMonitor: React.FC<AdminTransactionMonitorProps> = ({
  orders,
  deletedOrders = [],
  stats,
  isLoading,
  onRefresh,
  onUpdateOrderStatus,
  onDeleteOrder,
  onPurgeAllOrders,
  onRestoreOrder,
  onRestoreAllPaidOrders,
}) => {
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [visibleLimit, setVisibleLimit] = useState(25);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const [confirmPaidOrder, setConfirmPaidOrder] = useState<Order | null>(null);
  const [failModalOrder, setFailModalOrder] = useState<Order | null>(null);
  const [failReason, setFailReason] = useState('');
  const [deleteConfirmOrder, setDeleteConfirmOrder] = useState<Order | null>(null);
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false);
  const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
  const [purgeConfirmText, setPurgeConfirmText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const deletedPaidOrdersCount = useMemo(
    () => deletedOrders.filter((o) => normalizeDisplayStatus(o.status) === 'PAID').length,
    [deletedOrders]
  );

  // Keep open detail modal synced with latest refreshed orders (and close if soft-deleted)
  useEffect(() => {
    setSelectedOrder((prev) => (prev ? orders.find((o) => o.id === prev.id) || null : null));
  }, [orders]);

  useEffect(() => {
    setVisibleLimit(25);
  }, [filterStatus, deferredSearch]);

  const filteredOrders = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const normalized = normalizeDisplayStatus(order.status);
      if (filterStatus !== 'ALL' && normalized !== filterStatus) return false;
      if (!q) return true;
      const productsText = summarizeProducts(order).toLowerCase();
      const codeText = (getCustomerSubmittedCode(order) || '').toLowerCase();
      return (
        order.orderNumber.toLowerCase().includes(q) ||
        order.id.toLowerCase().includes(q) ||
        (order.customerName || '').toLowerCase().includes(q) ||
        (order.customerEmail || '').toLowerCase().includes(q) ||
        productsText.includes(q) ||
        codeText.includes(q)
      );
    });
  }, [orders, filterStatus, deferredSearch]);

  const visibleOrders = useMemo(
    () => filteredOrders.slice(0, visibleLimit),
    [filteredOrders, visibleLimit]
  );

  const renderStatusPill = (order: Order) => {
    const norm = normalizeDisplayStatus(order.status);
    if (norm === 'PAID') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          PAID
        </span>
      );
    }
    if (norm === 'FAILED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
          <XCircle className="w-3.5 h-3.5" />
          FAILED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
        <Clock className="w-3.5 h-3.5" />
        PENDING
      </span>
    );
  };

  const handleConfirmPaid = async () => {
    if (!confirmPaidOrder) return;
    setSubmitting(true);
    try {
      await onUpdateOrderStatus(confirmPaidOrder.id, 'PAID');
      setConfirmPaidOrder(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmFailed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!failModalOrder) return;
    setSubmitting(true);
    try {
      await onUpdateOrderStatus(failModalOrder.id, 'FAILED', failReason.trim() || undefined);
      setFailModalOrder(null);
      setFailReason('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmOrder) return;
    setSubmitting(true);
    try {
      await onDeleteOrder(deleteConfirmOrder.id);
      if (selectedOrder?.id === deleteConfirmOrder.id) {
        setSelectedOrder(null);
      }
      setDeleteConfirmOrder(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmPurgeAll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onPurgeAllOrders || purgeConfirmText.trim().toUpperCase() !== 'RESET') return;
    setSubmitting(true);
    try {
      await onPurgeAllOrders();
      setSelectedOrder(null);
      setIsPurgeModalOpen(false);
      setPurgeConfirmText('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Kelola &amp; Accept Order
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Verifikasi bukti transfer pelanggan dan klik Accept Order untuk mengonfirmasi pembayaran.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onPurgeAllOrders && orders.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setPurgeConfirmText('');
                setIsPurgeModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Bersihkan Riwayat</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Total Transaksi Berhasil</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3">{stats.totalPaidTransactions}</div>
          <div className="text-xs text-emerald-600 font-medium mt-1">Riwayat PAID aktif</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Total Pendapatan (PAID)</span>
            <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3 font-mono">
            {formatIdr(stats.totalPaidRevenueIdr)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Dari transaksi PAID aktif</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Transaksi PENDING</span>
            <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3">{stats.pendingTransactions}</div>
          <div className="text-xs text-amber-600 font-medium mt-1">Menunggu verifikasi admin</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Transaksi FAILED</span>
            <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-3">{stats.failedTransactions}</div>
          <div className="text-xs text-rose-600 font-medium mt-1">Ditolak / tidak valid</div>
        </div>
      </div>

      {/* Soft-Deleted Orders Archive Recovery Banner */}
      {deletedOrders.length > 0 && (onRestoreOrder || onRestoreAllPaidOrders) && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-emerald-900">
            <span className="font-bold">Arsip Transaksi Terhapus Ditemukan:</span>{' '}
            Terdapat <b>{deletedOrders.length}</b> transaksi yang sempat dihapus (soft-delete)
            {deletedPaidOrdersCount > 0 ? (
              <>
                , termasuk <b className="text-emerald-700">{deletedPaidOrdersCount} transaksi PAID</b>
              </>
            ) : null}{' '}
            yang masih tersimpan aman di database.
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {deletedPaidOrdersCount > 0 && onRestoreAllPaidOrders && (
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setSubmitting(true);
                  try {
                    await onRestoreAllPaidOrders();
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Pulihkan Semua PAID ({deletedPaidOrdersCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsRestoreModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-emerald-100/60 border border-emerald-300 text-emerald-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>Lihat Arsip ({deletedOrders.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'ALL', label: `Semua (${orders.length})` },
              { key: 'PENDING', label: `PENDING (${stats.pendingTransactions})` },
              { key: 'PAID', label: `PAID (${stats.totalPaidTransactions})` },
              { key: 'FAILED', label: `FAILED (${stats.failedTransactions})` },
            ] as { key: StatusFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterStatus(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                filterStatus === tab.key
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari invoice, Gmail, kode, atau produk..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-slate-900/15"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <ShoppingBag className="w-10 h-10 mx-auto mb-3 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">Belum ada transaksi yang sesuai</p>
            <p className="text-xs text-slate-500 mt-1">
              Checkout baru dan unggahan bukti transfer pelanggan akan muncul otomatis di sini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Invoice</th>
                  <th className="py-3.5 px-4">Pelanggan &amp; Gmail</th>
                  <th className="py-3.5 px-4">Produk</th>
                  <th className="py-3.5 px-4">Nominal &amp; Kode</th>
                  <th className="py-3.5 px-4">Tanggal &amp; Waktu</th>
                  <th className="py-3.5 px-4">Bukti Transfer</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleOrders.map((order) => {
                  const { dateStr, timeStr } = parseTransactionDateTime(order);
                  const productList = summarizeProducts(order);
                  const normStatus = normalizeDisplayStatus(order.status);
                  const submittedCode = getCustomerSubmittedCode(order);

                  return (
                    <tr
                      key={order.id}
                      onClick={() => {
                        setSelectedOrder(order);
                        setZoomScale(1);
                      }}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        <div>#{order.orderNumber}</div>
                        <div className="text-[11px] text-slate-400 font-normal">{order.id}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">
                          {order.customerName || order.paymentProof?.senderName || 'Pelanggan'}
                        </div>
                        <div className="text-xs text-slate-600 font-mono">{order.customerEmail}</div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <div className="text-slate-800 font-medium line-clamp-2" title={productList}>
                          {productList}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {order.paymentCurrency === 'USDT' && order.totalUsdt ? (
                            <div>
                              <div className="text-emerald-700">{formatUsdt(order.totalUsdt)}</div>
                              <div className="text-xs text-slate-400 font-normal">
                                ≈ {formatIdr(order.finalTotalIdr)}
                              </div>
                            </div>
                          ) : (
                            formatIdr(order.finalTotalIdr)
                          )}
                        </div>
                        {submittedCode && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Kode: <span className="font-semibold text-slate-700">{submittedCode}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-slate-800 font-medium text-xs">{dateStr}</div>
                        <div className="text-slate-500 font-mono text-xs">{timeStr}</div>
                        {order.verifiedAt && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Verif: {new Date(order.verifiedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {isSafeProofImageUrl(order.paymentProof?.imageUrl) ? (
                          <div className="flex items-center gap-2">
                            <img
                              src={order.paymentProof!.imageUrl}
                              alt={`Bukti ${order.orderNumber}`}
                              loading="lazy"
                              decoding="async"
                              className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-100"
                            />
                            <span className="text-xs font-medium text-emerald-700">Tersedia</span>
                          </div>
                        ) : order.paymentProof?.imageUrl ? (
                          <span className="inline-flex items-center gap-1 text-xs text-rose-600 font-medium">
                            <FileImage className="w-3.5 h-3.5" />
                            Format Tidak Aman
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                            <FileImage className="w-3.5 h-3.5" />
                            Belum Upload
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{renderStatusPill(order)}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {normStatus === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmPaidOrder(order);
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Accept Order
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFailModalOrder(order);
                                  setFailReason('');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                Tolak
                              </button>
                            </>
                          )}
                          {(normStatus === 'PAID' || normStatus === 'FAILED') && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteConfirmOrder(order);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
                              title="Hapus riwayat transaksi ini"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>HAPUS</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrder(order);
                              setZoomScale(1);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredOrders.length > visibleLimit && (
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 25)}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Muat Lebih Banyak ({filteredOrders.length - visibleOrders.length} tersisa)
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-4xl w-full my-auto overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Detail Transaksi #{selectedOrder.orderNumber}
                </h2>
                <p className="text-xs text-slate-500 font-mono">ID: {selectedOrder.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 max-h-[82vh] overflow-y-auto">
              {/* Left: Proof Viewer */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Bukti Transfer Pelanggan
                  </span>
                  {selectedOrder.paymentProof?.imageUrl && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setZoomScale((z) => Math.max(0.75, z - 0.25))}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Perkecil"
                      >
                        <ZoomOut className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-mono font-semibold text-slate-700 px-1.5">
                        {Math.round(zoomScale * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setZoomScale((z) => Math.min(3, z + 0.25))}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                        title="Perbesar"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsLightboxOpen(true)}
                        className="p-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                        title="Layar Penuh"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {isSafeProofImageUrl(selectedOrder.paymentProof?.imageUrl) ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 overflow-auto max-h-[420px] flex items-center justify-center">
                    <img
                      src={selectedOrder.paymentProof!.imageUrl}
                      alt={`Bukti ${selectedOrder.orderNumber}`}
                      style={{ transform: `scale(${zoomScale})`, transformOrigin: 'center center' }}
                      className="max-w-full h-auto rounded-lg transition-transform duration-150"
                    />
                  </div>
                ) : selectedOrder.paymentProof?.imageUrl ? (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-center text-rose-700 text-xs font-medium">
                    Preview gambar diblokir karena sumber URL bukti pembayaran bukan format gambar lokal/base64 yang aman.
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-10 text-center text-slate-400">
                    <FileImage className="w-10 h-10 mx-auto mb-2" />
                    <p className="text-xs font-medium">
                      Pelanggan belum mengunggah bukti transfer.
                    </p>
                  </div>
                )}
              </div>

              {/* Right: Transaction Info & Actions */}
              <div className="space-y-4">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Status Pembayaran</span>
                    {renderStatusPill(selectedOrder)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Nominal Pembayaran</span>
                    <span className="font-mono font-bold text-slate-900">
                      {selectedOrder.paymentCurrency === 'USDT' && selectedOrder.totalUsdt
                        ? `${formatUsdt(selectedOrder.totalUsdt)} (≈ ${formatIdr(selectedOrder.finalTotalIdr)})`
                        : formatIdr(selectedOrder.finalTotalIdr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Nomor Invoice</span>
                    <span className="font-mono font-semibold text-slate-900">
                      #{selectedOrder.orderNumber}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Nama Pelanggan</span>
                    <span className="font-semibold text-slate-900 text-right">
                      {selectedOrder.customerName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Gmail / Email</span>
                    <span className="font-mono font-semibold text-slate-900 text-xs text-right">
                      {selectedOrder.customerEmail}
                    </span>
                  </div>
                  {selectedOrder.customerWhatsApp && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">WhatsApp</span>
                      <span className="font-mono text-slate-700 text-xs">
                        {selectedOrder.customerWhatsApp}
                      </span>
                    </div>
                  )}
                  {(getCustomerSubmittedCode(selectedOrder) || selectedOrder.paymentProof?.notes) && (
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-slate-500">Kode / Catatan Pelanggan</span>
                      <span className="font-mono font-semibold text-slate-900 text-xs text-right">
                        {getCustomerSubmittedCode(selectedOrder) || '-'}
                        {selectedOrder.paymentProof?.notes
                          ? ` • ${selectedOrder.paymentProof.notes}`
                          : ''}
                      </span>
                    </div>
                  )}
                  {(() => {
                    const { dateStr, timeStr } = parseTransactionDateTime(selectedOrder);
                    return (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Tanggal Transaksi</span>
                          <span className="font-medium text-slate-900">{dateStr}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Waktu Transaksi</span>
                          <span className="font-mono font-medium text-slate-900">{timeStr}</span>
                        </div>
                      </>
                    );
                  })()}
                  {selectedOrder.verifiedAt && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Waktu Keputusan Admin</span>
                      <span className="font-mono text-xs text-slate-800 text-right">
                        {new Date(selectedOrder.verifiedAt).toLocaleString('id-ID')}
                        {selectedOrder.verifiedByAdminName
                          ? ` (${selectedOrder.verifiedByAdminName})`
                          : ''}
                      </span>
                    </div>
                  )}
                </div>

                {/* Purchased Products */}
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Produk Dibeli
                  </div>
                  <div className="divide-y divide-slate-100">
                    {(selectedOrder.items || []).map((item, idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between text-sm">
                        <div>
                          <div className="font-semibold text-slate-900">
                            {item.product?.name || item.product?.id}
                          </div>
                          {item.selectedTier?.label && (
                            <div className="text-xs text-slate-500">Paket: {item.selectedTier.label}</div>
                          )}
                        </div>
                        <div className="text-right font-mono text-xs text-slate-700">
                          <div>Qty: {item.quantity}</div>
                          {item.finalPriceIdr && (
                            <div className="font-semibold text-slate-900">
                              {formatIdr(item.finalPriceIdr * item.quantity)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedOrder.rejectionReason && normalizeDisplayStatus(selectedOrder.status) === 'FAILED' && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                    <span className="font-semibold">Alasan Penolakan:</span> {selectedOrder.rejectionReason}
                  </div>
                )}

                {selectedOrder.adminHistory && selectedOrder.adminHistory.length > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs">
                    <div className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5" />
                      <span>Riwayat Verifikasi</span>
                    </div>
                    {selectedOrder.adminHistory.map((h, i) => (
                      <div key={i} className="text-slate-600 border-t border-slate-200 pt-1">
                        <b>{h.action}</b> oleh <b>{h.adminUsername}</b> (
                        {new Date(h.timestamp).toLocaleString('id-ID')})
                        {h.reason ? ` — "${h.reason}"` : ''}
                      </div>
                    ))}
                  </div>
                )}

                {/* Decision Buttons (PENDING -> PAID or FAILED) */}
                {normalizeDisplayStatus(selectedOrder.status) === 'PENDING' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setConfirmPaidOrder(selectedOrder)}
                      disabled={submitting}
                      className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      Accept Order (PAID)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFailModalOrder(selectedOrder);
                        setFailReason('');
                      }}
                      disabled={submitting}
                      className="py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      TOLAK (FAILED)
                    </button>
                  </div>
                ) : (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmOrder(selectedOrder)}
                      disabled={submitting}
                      className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-300 text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>HAPUS RIWAYAT TRANSAKSI INI</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULLSCREEN LIGHTBOX */}
      {isLightboxOpen && isSafeProofImageUrl(selectedOrder?.paymentProof?.imageUrl) && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-xl bg-white text-slate-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={selectedOrder.paymentProof.imageUrl}
            alt="Bukti Transfer Fullscreen"
            className="max-w-full max-h-[90vh] object-contain rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* CONFIRM PAID / ACCEPT ORDER MODAL */}
      {confirmPaidOrder && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Konfirmasi Accept Order (PAID)</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Apakah Anda yakin pembayaran sebesar{' '}
              <span className="font-mono font-bold text-slate-900">
                {confirmPaidOrder.paymentCurrency === 'USDT' && confirmPaidOrder.totalUsdt
                  ? `${formatUsdt(confirmPaidOrder.totalUsdt)}`
                  : formatIdr(confirmPaidOrder.finalTotalIdr)}
              </span>{' '}
              untuk invoice <span className="font-mono font-bold">#{confirmPaidOrder.orderNumber}</span>{' '}
              ({confirmPaidOrder.customerEmail}) sudah valid? Status pesanan akan diperbarui ke <b>PAID</b> dan pelanggan langsung menerima notifikasi.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPaidOrder(null)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmPaid}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Menyimpan...' : 'Ya, Accept Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT / FAILED MODAL */}
      {failModalOrder && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmFailed}
            className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-rose-600">
              Tolak Pembayaran #{failModalOrder.orderNumber}
            </h3>
            <p className="text-xs text-slate-500">
              Transaksi akan masuk ke riwayat <b>FAILED</b> dan pelanggan menerima notifikasi penolakan.
            </p>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Alasan Penolakan (Opsional)
              </label>
              <textarea
                rows={3}
                value={failReason}
                onChange={(e) => setFailReason(e.target.value)}
                placeholder="Contoh: Nominal tidak sesuai, mutasi belum masuk, atau bukti tidak valid."
                className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setFailModalOrder(null)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Menyimpan...' : 'Ya, TOLAK (FAILED)'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SOFT DELETE CONFIRM MODAL */}
      {deleteConfirmOrder && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-rose-600">Hapus Riwayat Transaksi?</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Anda yakin ingin menghapus riwayat transaksi{' '}
              <span className="font-mono font-bold text-slate-900">
                #{deleteConfirmOrder.orderNumber}
              </span>{' '}
              ({deleteConfirmOrder.customerEmail}) dari daftar aktif?
            </p>
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
              Transaksi ini diarsipkan secara soft delete (tidak menghapus transaksi pelanggan lain) dan tidak lagi dihitung ke Total Pendapatan.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeleteConfirmOrder(null)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Menghapus...' : 'Ya, HAPUS'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PURGE COMPROMISED HISTORY CONFIRM MODAL */}
      {isPurgeModalOpen && onPurgeAllOrders && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmPurgeAll}
            className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-rose-600">
              Bersihkan Seluruh Riwayat Transaksi?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Gunakan fitur pemulihan ini untuk menghapus seluruh riwayat transaksi &amp; notifikasi palsu hasil manipulasi insiden agar dashboard bersih kembali.
            </p>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Ketik <code className="bg-slate-100 px-1.5 py-0.5 rounded text-rose-700">RESET</code> untuk konfirmasi
              </label>
              <input
                type="text"
                value={purgeConfirmText}
                onChange={(e) => setPurgeConfirmText(e.target.value)}
                placeholder="RESET"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 font-mono uppercase"
              />
            </div>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setIsPurgeModalOpen(false)}
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting || purgeConfirmText.trim().toUpperCase() !== 'RESET'}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Membersihkan...' : 'Bersihkan Sekarang'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESTORE ARCHIVED / SOFT-DELETED ORDERS MODAL */}
      {isRestoreModalOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-3xl w-full my-auto overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Arsip Transaksi Terhapus ({deletedOrders.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Pilih transaksi yang ingin dipulihkan kembali ke daftar riwayat aktif dan perhitungan pendapatan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRestoreModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 max-h-[65vh] overflow-y-auto divide-y divide-slate-100">
              {deletedOrders.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  Tidak ada transaksi terhapus di arsip database.
                </p>
              ) : (
                deletedOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900">
                          #{ord.orderNumber}
                        </span>
                        {renderStatusPill(ord)}
                        <span className="font-mono font-semibold text-xs text-slate-700">
                          {formatIdr(ord.finalTotalIdr)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        {ord.customerName} ({ord.customerEmail}) &bull; {summarizeProducts(ord)}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Dihapus:{' '}
                        {ord.deletedAt
                          ? new Date(ord.deletedAt).toLocaleString('id-ID')
                          : '-'}{' '}
                        {ord.deletedByAdminName ? `oleh ${ord.deletedByAdminName}` : ''}
                      </div>
                    </div>

                    {onRestoreOrder && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={async () => {
                          setSubmitting(true);
                          try {
                            await onRestoreOrder(ord.id);
                          } finally {
                            setSubmitting(false);
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Pulihkan</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              {deletedPaidOrdersCount > 0 && onRestoreAllPaidOrders ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={async () => {
                    setSubmitting(true);
                    try {
                      await onRestoreAllPaidOrders();
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Pulihkan Semua PAID ({deletedPaidOrdersCount})</span>
                </button>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={() => setIsRestoreModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
