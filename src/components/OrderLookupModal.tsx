import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  X,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  Package,
  Calendar,
  UploadCloud,
  MessageCircle,
  XCircle,
  Lock,
} from 'lucide-react';
import { Order } from '../types';
import { formatIdr, formatPriceByLanguage, formatUsdt } from '../services/currencyService';
import {
  lookupOrders,
  saveOrderToLocalStore,
  getStoredOrderAccessToken,
  getStoredOrders,
} from '../services/orderService';
import { useLanguage } from '../context/LanguageContext';
import { ModalPortal } from './ModalPortal';

interface OrderLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenUploadProof?: (order: Order) => void;
  defaultEmail?: string;
  initialOrderNumber?: string;
}

type OrderDecisionFilter = 'ALL' | 'PAID' | 'FAILED' | 'PENDING';

function normalizeDecisionGroup(status: Order['status']): 'PAID' | 'FAILED' | 'PENDING' | 'OTHER' {
  if (status === 'PAID' || status === 'FULFILLED') return 'PAID';
  if (status === 'FAILED' || status === 'REJECTED') return 'FAILED';
  if (status === 'PENDING') return 'PENDING';
  return 'OTHER';
}

export const OrderLookupModal: React.FC<OrderLookupModalProps> = ({
  isOpen,
  onClose,
  onOpenUploadProof,
  defaultEmail = '',
  initialOrderNumber = '',
}) => {
  const { language, t } = useLanguage();
  const [orderQuery, setOrderQuery] = useState(initialOrderNumber);
  const [emailQuery, setEmailQuery] = useState(defaultEmail);
  const [isLoading, setIsLoading] = useState(false);
  const [foundOrders, setFoundOrders] = useState<Order[]>([]);
  const [searchedOrder, setSearchedOrder] = useState<Order | null>(null);
  const [decisionFilter, setDecisionFilter] = useState<OrderDecisionFilter>('ALL');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [zoomProofUrl, setZoomProofUrl] = useState<string | null>(null);

  const performLookup = useCallback(
    async (rawOrderNum: string, rawEmail: string) => {
      const cleanOrderQuery = rawOrderNum.trim().replace(/^#+/, '');
      const cleanEmail = rawEmail.trim();

      if (!cleanOrderQuery && !cleanEmail) {
        setErrorMessage('Masukkan Nomor Pesanan dan Email Anda untuk melacak pesanan.');
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);
      setSearchedOrder(null);
      setFoundOrders([]);
      setDecisionFilter('ALL');

      try {
        const storedToken = cleanOrderQuery ? getStoredOrderAccessToken(cleanOrderQuery) : undefined;
        const params = new URLSearchParams();
        if (cleanOrderQuery) params.set('orderNumber', cleanOrderQuery);
        if (cleanEmail) params.set('email', cleanEmail);
        if (storedToken) params.set('token', storedToken);

        const res = await fetch(`/api/orders?${params.toString()}`, {
          cache: 'no-store',
        }).catch(() => null);

        const serverOrders: Order[] = [];
        let primaryFromServer: Order | null = null;
        let errData: any = null;

        if (res) {
          const data = await res.json().catch(() => null);
          if (res.ok && data?.success) {
            if (Array.isArray(data.orders)) {
              for (const o of data.orders) {
                saveOrderToLocalStore(o);
                serverOrders.push(o);
              }
            }
            if (data.order) {
              saveOrderToLocalStore(data.order);
              primaryFromServer = data.order;
              if (!serverOrders.some((o) => o.id === data.order.id)) {
                serverOrders.unshift(data.order);
              }
            }
          } else {
            errData = data;
            // Enforce strict security on 403 ACCESS_TOKEN_OR_EMAIL_REQUIRED: do not bypass via local cache
            if (res.status === 403 && data?.code === 'ACCESS_TOKEN_OR_EMAIL_REQUIRED') {
              throw new Error(
                data.error ||
                  'Masukkan Email pembeli yang terdaftar untuk memverifikasi kepemilikan pesanan ini.'
              );
            }
          }
        }

        // Only merge local orders that are already authenticated in this browser (same customer email or stored access token)
        const localMatches = lookupOrders(cleanOrderQuery, cleanEmail).filter((localOrd) => {
          const hasLocalToken = Boolean(localOrd.customerAccessToken);
          const hasEmailMatch =
            Boolean(cleanEmail) &&
            localOrd.customerEmail.toLowerCase() === cleanEmail.toLowerCase();
          return hasLocalToken || hasEmailMatch;
        });

        const mergedMap = new Map<string, Order>();
        for (const o of serverOrders) {
          mergedMap.set(o.id, o);
        }
        for (const localOrd of localMatches) {
          if (!mergedMap.has(localOrd.id)) {
            mergedMap.set(localOrd.id, localOrd);
          }
        }

        const mergedList = Array.from(mergedMap.values());
        if (mergedList.length > 0) {
          setFoundOrders(mergedList);
          setSearchedOrder(primaryFromServer || mergedList[0]);
          setIsLoading(false);
          return;
        }

        throw new Error(
          errData?.error || 'Pesanan tidak ditemukan. Periksa kembali No. Order / Email Anda.'
        );
      } catch (err: any) {
        setErrorMessage(err.message || 'Gagal mencari data pesanan.');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Sync with notification click or logged-in user email when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const targetOrder = initialOrderNumber.trim();
    const targetEmail = (defaultEmail || '').trim();

    if (targetOrder) {
      setOrderQuery(targetOrder);
      performLookup(targetOrder, emailQuery || targetEmail);
      return;
    }

    if (targetEmail && !emailQuery) {
      setEmailQuery(targetEmail);
    }

    // Automatically load recent verified orders belonging to this browser on open
    const stored = getStoredOrders();
    if (stored.length > 0 && foundOrders.length === 0) {
      const latest = stored[0];
      performLookup(latest.orderNumber, targetEmail || latest.customerEmail);
    }
  }, [isOpen, initialOrderNumber, defaultEmail]);

  const filteredList = useMemo(() => {
    if (decisionFilter === 'ALL') return foundOrders;
    return foundOrders.filter((o) => normalizeDecisionGroup(o.status) === decisionFilter);
  }, [foundOrders, decisionFilter]);

  if (!isOpen) return null;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLookup(orderQuery, emailQuery);
  };

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'FULFILLED':
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#386B51] bg-[#4D896A]/10 border border-[#4D896A]/20 px-2.5 py-1 rounded-lg">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#4D896A]" />
            Pembayaran Disetujui (PAID)
          </span>
        );
      case 'FAILED':
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E3539] bg-[#C94B50]/10 border border-[#C94B50]/20 px-2.5 py-1 rounded-lg">
            <XCircle className="w-3.5 h-3.5 text-[#C94B50]" />
            Pembayaran Ditolak ({status})
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171C2B] bg-[#E9E5DC] px-2.5 py-1 rounded-lg">
            <Clock className="w-3.5 h-3.5 text-[#747782]" />
            Menunggu Verifikasi (PENDING)
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747782] bg-[#F6F4EF] border border-[#E3DED5] px-2.5 py-1 rounded-lg">
            {t('order_lookup.status_expired')}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E3539] bg-[#C94B50]/10 border border-[#C94B50]/20 px-2.5 py-1 rounded-lg">
            <AlertCircle className="w-3.5 h-3.5 text-[#C94B50]" />
            {status}
          </span>
        );
    }
  };

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="modal-content bg-white sm:rounded-2xl max-w-2xl w-full min-h-[100dvh] sm:min-h-0 p-5 sm:p-7 shadow-[0_24px_60px_-16px_rgba(23,28,43,0.22)] border-0 sm:border border-[#E3DED5] relative">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 w-8 h-8 rounded-lg bg-[#F6F4EF] border border-[#E3DED5] text-[#747782] hover:text-[#171C2B] hover:border-[#CFC8BA] flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="mb-6 pr-10">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747782] mb-1.5">
            <Package className="w-3.5 h-3.5 text-[#C94B50]" />
            <span>{t('order_lookup.badge')}</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#171C2B] tracking-[-0.02em]">
            {t('order_lookup.title')}
          </h3>
          <p className="text-xs text-[#747782] mt-1 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#4D896A] shrink-0" />
            <span>
              Masukkan Nomor Invoice dan Email pembelian Anda untuk melihat status verifikasi admin.
            </span>
          </p>
        </div>

        {/* Search Form */}
        <form
          onSubmit={handleLookup}
          className="space-y-3.5 mb-5 bg-[#F6F4EF]/70 p-4 rounded-xl border border-[#E3DED5]"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#171C2B] mb-1">
                {t('order_lookup.order_id_label')}
              </label>
              <input
                type="text"
                placeholder={t('order_lookup.order_id_placeholder')}
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                className="w-full h-10 px-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171C2B] mb-1">
                {t('order_lookup.email_label')}
              </label>
              <input
                type="email"
                placeholder="email@anda.com"
                value={emailQuery}
                onChange={(e) => setEmailQuery(e.target.value)}
                className="w-full h-10 px-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-10 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
          >
            {isLoading ? (
              <span>{t('order_lookup.btn_searching')}</span>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>{t('order_lookup.btn_search')}</span>
              </>
            )}
          </button>
        </form>

        {/* Error Feedback */}
        {errorMessage && (
          <div className="p-3.5 bg-[#C94B50]/10 border border-[#C94B50]/25 rounded-xl flex items-center gap-2.5 text-xs text-[#9E3539] font-medium mb-5">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#C94B50]" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Order Results */}
        {foundOrders.length > 0 && (
          <div className="space-y-4 max-h-[52vh] overflow-y-auto slim-scrollbar pr-1">
            {foundOrders.length > 1 && (
              <div className="p-3.5 bg-[#F6F4EF]/70 border border-[#E3DED5] rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#171C2B]">
                    Ditemukan {foundOrders.length} Pesanan
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { key: 'ALL', label: 'Semua' },
                        { key: 'PAID', label: 'Disetujui' },
                        { key: 'FAILED', label: 'Ditolak' },
                        { key: 'PENDING', label: 'Menunggu' },
                      ] as { key: OrderDecisionFilter; label: string }[]
                    ).map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          setDecisionFilter(tab.key);
                          const nextList =
                            tab.key === 'ALL'
                              ? foundOrders
                              : foundOrders.filter(
                                  (o) => normalizeDecisionGroup(o.status) === tab.key
                                );
                          if (nextList.length > 0) {
                            setSearchedOrder(nextList[0]);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                          decisionFilter === tab.key
                            ? 'bg-[#171C2B] text-white border-[#171C2B]'
                            : 'bg-white text-[#171C2B] border-[#E3DED5] hover:bg-[#E9E5DC]/60'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredList.length === 0 ? (
                  <p className="text-xs text-[#747782] py-2">
                    Tidak ada pesanan pada kategori status ini.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredList.map((ord) => {
                      const isSelected = searchedOrder?.id === ord.id;
                      const grp = normalizeDecisionGroup(ord.status);
                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => setSearchedOrder(ord)}
                          className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-white border-[#171C2B] ring-1 ring-[#171C2B]'
                              : 'bg-white border-[#E3DED5] hover:border-[#CFC8BA]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-xs text-[#171C2B]">
                              #{ord.orderNumber}
                            </span>
                            <span
                              className={`text-[10px] font-medium px-2 py-0.5 rounded-md ${
                                grp === 'PAID'
                                  ? 'bg-[#4D896A]/10 text-[#386B51]'
                                  : grp === 'FAILED'
                                  ? 'bg-[#C94B50]/10 text-[#9E3539]'
                                  : 'bg-[#E9E5DC] text-[#171C2B]'
                              }`}
                            >
                              {grp === 'PAID'
                                ? 'Disetujui'
                                : grp === 'FAILED'
                                ? 'Ditolak'
                                : ord.status}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#747782] truncate mt-1">
                            {ord.items.map((i) => i.product.name).join(', ')}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Selected Order Detail */}
            {searchedOrder && (
              <>
                <div className="p-5 rounded-2xl bg-white border border-[#E3DED5] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E3DED5]">
                    <div>
                      <span className="text-[11px] text-[#747782] block">
                        {t('order_lookup.invoice_number')}
                      </span>
                      <h4 className="text-base font-bold text-[#171C2B] font-mono">
                        #{searchedOrder.orderNumber}
                      </h4>
                      <div className="flex items-center gap-1.5 text-xs text-[#747782] mt-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          {searchedOrder.createdAtIso
                            ? new Date(searchedOrder.createdAtIso).toLocaleString('id-ID')
                            : searchedOrder.createdAt}
                        </span>
                      </div>
                    </div>
                    <div>{getStatusBadge(searchedOrder.status)}</div>
                  </div>

                  {/* Admin Decision Banners */}
                  {(searchedOrder.status === 'PAID' || searchedOrder.status === 'FULFILLED') && (
                    <div className="p-3.5 bg-[#4D896A]/10 border border-[#4D896A]/25 rounded-xl text-xs text-[#2B543F] flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#4D896A] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold">
                          Pembayaran Berhasil Diverifikasi &amp; Disetujui Admin (PAID)
                        </div>
                        <div className="text-[11px] text-[#386B51] mt-0.5">
                          {searchedOrder.verifiedAt
                            ? `Diverifikasi${
                                searchedOrder.verifiedByAdminName
                                  ? ` oleh ${searchedOrder.verifiedByAdminName}`
                                  : ''
                              } pada ${new Date(searchedOrder.verifiedAt).toLocaleString('id-ID')}.`
                            : 'Pembayaran Anda telah diverifikasi oleh admin.'}
                        </div>
                      </div>
                    </div>
                  )}

                  {(searchedOrder.status === 'FAILED' || searchedOrder.status === 'REJECTED') && (
                    <div className="p-3.5 bg-[#C94B50]/10 border border-[#C94B50]/25 rounded-xl text-xs text-[#9E3539] flex items-start gap-2.5">
                      <XCircle className="w-4 h-4 text-[#C94B50] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold">
                          Pembayaran Tidak Disetujui / Ditolak Admin ({searchedOrder.status})
                        </div>
                        {searchedOrder.rejectionReason && (
                          <div className="text-[11px] mt-0.5">
                            Alasan Penolakan: {searchedOrder.rejectionReason}
                          </div>
                        )}
                        {searchedOrder.verifiedAt && (
                          <div className="text-[11px] opacity-80 mt-0.5">
                            Waktu Verifikasi Admin:{' '}
                            {new Date(searchedOrder.verifiedAt).toLocaleString('id-ID')}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[11px] text-[#747782] block">
                        {t('order_lookup.buyer')}
                      </span>
                      <span className="font-medium text-[#171C2B]">
                        {searchedOrder.customerName}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#747782] block">Email Pelanggan</span>
                      <span className="font-mono text-[#171C2B] font-medium">
                        {searchedOrder.customerEmail}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#747782] block">
                        {t('order_lookup.total_paid')}
                      </span>
                      <span className="font-semibold text-[#C94B50] font-mono tabular-nums block">
                        {searchedOrder.paymentCurrency === 'USDT' && searchedOrder.totalUsdt
                          ? `${formatUsdt(searchedOrder.totalUsdt)} (BEP20)`
                          : formatPriceByLanguage(searchedOrder.finalTotalIdr, language)}
                      </span>
                      {(searchedOrder.paymentCurrency === 'USDT' || language !== 'id') && (
                        <span className="text-[11px] text-[#747782] font-mono tabular-nums block">
                          ≈ {formatIdr(searchedOrder.finalTotalIdr)}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[11px] text-[#747782] block">Kode / Referensi</span>
                      <span className="font-mono font-medium text-[#171C2B]">
                        {searchedOrder.customerCode ||
                          searchedOrder.paymentProof?.customerCode ||
                          (searchedOrder.uniqueCode > 0
                            ? `Kode Unik ${searchedOrder.uniqueCode}`
                            : '-')}
                      </span>
                      {searchedOrder.paymentProof?.notes && (
                        <span className="block text-[11px] text-[#747782]">
                          {searchedOrder.paymentProof.notes}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Items Purchased */}
                  <div className="pt-3 border-t border-[#E3DED5]">
                    <span className="text-xs font-medium text-[#747782] block mb-2">
                      {t('order_lookup.ordered_products')} ({searchedOrder.items.length})
                    </span>
                    <div className="space-y-1.5">
                      {searchedOrder.items.map((it, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between bg-[#F6F4EF]/70 px-3 py-2 rounded-xl border border-[#E3DED5] text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-[#171C2B]">{it.product.name}</span>
                            <span className="text-[#747782]">×{it.quantity}</span>
                          </div>
                          <span className="text-[#747782]">{it.product.durationBadge}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Upload Proof CTA */}
                  {(searchedOrder.status === 'PENDING' ||
                    searchedOrder.status === 'REJECTED' ||
                    searchedOrder.status === 'FAILED') && (
                    <div className="p-3.5 bg-[#F6F4EF] border border-[#E3DED5] rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-semibold text-[#171C2B] block">
                          {searchedOrder.status === 'REJECTED' || searchedOrder.status === 'FAILED'
                            ? 'Pembayaran Ditolak — Unggah Bukti Baru'
                            : searchedOrder.paymentProof
                            ? 'Bukti diterima & menunggu verifikasi admin'
                            : t('order_lookup.already_paid_q')}
                        </span>
                        <span className="text-[11px] text-[#747782]">
                          {(searchedOrder.status === 'REJECTED' ||
                            searchedOrder.status === 'FAILED') &&
                          searchedOrder.rejectionReason
                            ? `Alasan: ${searchedOrder.rejectionReason}`
                            : searchedOrder.paymentProof
                            ? 'Anda dapat menunggu persetujuan admin atau mengganti foto bukti transfer.'
                            : t('order_lookup.already_paid_desc')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenUploadProof) {
                            onOpenUploadProof(searchedOrder);
                          }
                        }}
                        className="w-full sm:w-auto h-9 px-3.5 bg-[#C94B50] hover:bg-[#B13B40] text-white rounded-xl text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>
                          {searchedOrder.status === 'REJECTED' || searchedOrder.status === 'FAILED'
                            ? 'Unggah Bukti Baru'
                            : searchedOrder.paymentProof
                            ? 'Ganti Bukti'
                            : t('order_lookup.upload_proof_btn')}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Payment Proof Preview */}
                  {searchedOrder.paymentProof && (
                    <div className="p-3.5 bg-[#F6F4EF]/70 border border-[#E3DED5] rounded-xl space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#386B51] flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#4D896A]" />
                          {
                            {
                              id: 'Bukti Pembayaran Tersimpan',
                              en: 'Saved Payment Receipt',
                              zh: '已保存的付款凭证',
                              ms: 'Bukti Pembayaran Disimpan',
                            }[language]
                          }
                        </span>
                        <span className="text-[11px] text-[#747782] font-mono">
                          {new Date(searchedOrder.paymentProof.uploadedAt).toLocaleTimeString(
                            language === 'id'
                              ? 'id-ID'
                              : language === 'zh'
                              ? 'zh-CN'
                              : language === 'ms'
                              ? 'ms-MY'
                              : 'en-US',
                            { hour: '2-digit', minute: '2-digit' }
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-[#E3DED5]">
                        <button
                          type="button"
                          onClick={() => setZoomProofUrl(searchedOrder.paymentProof!.imageUrl)}
                          className="w-12 h-12 rounded-lg border border-[#E3DED5] overflow-hidden shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                          title="Perbesar bukti transfer"
                        >
                          <img
                            src={searchedOrder.paymentProof.imageUrl}
                            alt="Bukti Transfer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                        <div className="text-xs flex-1 min-w-0">
                          <div className="font-medium text-[#171C2B] truncate">
                            {searchedOrder.paymentProof.senderName} ({searchedOrder.paymentProof.senderBank})
                          </div>
                          <div className="text-[11px] text-[#747782] font-mono tabular-nums mt-0.5">
                            {searchedOrder.paymentCurrency === 'USDT'
                              ? formatUsdt(
                                  searchedOrder.paymentProof.transferAmount ||
                                    searchedOrder.totalUsdt ||
                                    0
                                )
                              : formatIdr(
                                  searchedOrder.paymentProof.transferAmount ||
                                    searchedOrder.finalTotalIdr
                                )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* WhatsApp Claim for PAID / FULFILLED */}
                {(searchedOrder.status === 'PAID' || searchedOrder.status === 'FULFILLED') && (
                  <div className="p-5 rounded-2xl bg-[#4D896A]/10 border border-[#4D896A]/25 text-center flex flex-col items-center space-y-3">
                    <h4 className="font-display text-sm sm:text-base font-semibold text-[#171C2B]">
                      {t('order_lookup.claim_now_title')}
                    </h4>
                    <a
                      href={`https://wa.me/6285124935573?text=${encodeURIComponent(
                        {
                          id: `Halo Admin, saya ingin mengambil akun untuk pesanan #${searchedOrder.orderNumber}.`,
                          en: `Hello Admin, I would like to claim my account credentials for order #${searchedOrder.orderNumber}.`,
                          zh: `您好管理员，我想领取订单 #${searchedOrder.orderNumber} 的账号凭据。`,
                          ms: `Helo Admin, saya ingin menuntut kredensial akaun untuk pesanan #${searchedOrder.orderNumber}.`,
                        }[language]
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="h-10 px-5 rounded-xl bg-[#4D896A] hover:bg-[#3F7458] text-white font-medium text-xs sm:text-sm transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{t('order_lookup.claim_whatsapp_btn')}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Fullscreen Proof Preview Overlay */}
        {zoomProofUrl && (
          <div
            className="fixed inset-0 z-[70] bg-[#171C2B]/85 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setZoomProofUrl(null)}
          >
            <button
              type="button"
              onClick={() => setZoomProofUrl(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white text-[#171C2B] flex items-center justify-center cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomProofUrl}
              alt="Preview Bukti Transfer"
              className="max-w-full max-h-[85vh] object-contain rounded-xl border border-white/20"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
      </div>
    </ModalPortal>
  );
};
