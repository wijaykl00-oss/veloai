import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  UploadCloud,
  FileImage,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Check,
  Send,
  ExternalLink,
  CreditCard,
  Building2,
  Smartphone,
  Trash2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Order, USDT_BEP20_WALLET_ADDRESS } from '../types';
import { formatIdr, formatPriceByLanguage, formatUsdt } from '../services/currencyService';
import {
  lookupOrder,
  submitPaymentProof,
  validateProofImageFileClient,
  PROOF_FILE_INPUT_ACCEPT,
  getStoredOrderAccessToken,
} from '../services/orderService';
import { ModalPortal } from './ModalPortal';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';

interface UploadProofModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOrder?: Order | null;
  initialOrderNumber?: string;
  onProofSubmitted?: (order: Order) => void;
}

const POPULAR_PAYMENT_SOURCES = [
  'BCA',
  'Bank Mandiri',
  'BRI',
  'BNI',
  'BSI',
  'GoPay',
  'DANA',
  'OVO',
  'ShopeePay',
  'SeaBank',
  'QRIS Bank Lainnya',
];

export const UploadProofModal: React.FC<UploadProofModalProps> = ({
  isOpen,
  onClose,
  initialOrder,
  initialOrderNumber,
  onProofSubmitted,
}) => {
  const { language, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const [orderQuery, setOrderQuery] = useState(initialOrderNumber || initialOrder?.orderNumber || '');
  const [activeOrder, setActiveOrder] = useState<Order | null>(initialOrder || null);
  const [isSearchingOrder, setIsSearchingOrder] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Form Fields
  const [senderName, setSenderName] = useState(initialOrder?.customerName || '');
  const [senderBank, setSenderBank] = useState('BCA');
  const [customBank, setCustomBank] = useState('');
  const [transferAmount, setTransferAmount] = useState<string>('');
  const [notes, setNotes] = useState('');

  // Image Upload State
  const [proofImageBase64, setProofImageBase64] = useState<string>('');
  const [imageFileName, setImageFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync state with props
  useEffect(() => {
    if (isOpen) {
      const order = initialOrder || (initialOrderNumber ? lookupOrder(initialOrderNumber) : null);
      if (order) {
        setActiveOrder(order);
        setOrderQuery(order.orderNumber);
        setSenderName(order.customerName || '');
        setTransferAmount(
          order.paymentCurrency === 'USDT' && order.totalUsdt
            ? Number(order.totalUsdt).toFixed(2)
            : order.finalTotalIdr.toString()
        );
      } else if (initialOrderNumber) {
        setOrderQuery(initialOrderNumber);
      }
      setSubmitSuccess(false);
      setSubmitError(null);
      setIsSubmitting(false);
    }
  }, [isOpen, initialOrder, initialOrderNumber]);

  // Support paste from clipboard
  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            processFile(blob);
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSearchOrder = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!orderQuery.trim()) return;

    setIsSearchingOrder(true);
    setSearchError(null);

    try {
      // Look up locally first
      const local = lookupOrder(orderQuery.trim());
      if (local) {
        setActiveOrder(local);
        setSenderName(local.customerName);
        setTransferAmount(
          local.paymentCurrency === 'USDT' && local.totalUsdt
            ? Number(local.totalUsdt).toFixed(2)
            : local.finalTotalIdr.toString()
        );
        setIsSearchingOrder(false);
        return;
      }

      // Try server using clean query param (avoids URL hash "#" issues) + stored access token if any
      const cleanQuery = orderQuery.trim().replace(/^#+/, '');
      const storedToken = getStoredOrderAccessToken(cleanQuery);
      const params = new URLSearchParams({ orderNumber: cleanQuery });
      if (storedToken) params.set('token', storedToken);

      const res = await fetch(`/api/orders?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && data.order) {
        setActiveOrder(data.order);
        setSenderName(data.order.customerName);
        setTransferAmount(
          data.order.paymentCurrency === 'USDT' && data.order.totalUsdt
            ? Number(data.order.totalUsdt).toFixed(2)
            : data.order.finalTotalIdr.toString()
        );
      } else {
        setSearchError(
          pick({
            id: 'Nomor Order / Invoice tidak ditemukan. Mohon cek kembali.',
            en: 'Order / Invoice number not found. Please verify and try again.',
            zh: '未找到该订单号，请核对后重试。',
            ms: 'Nombor Pesanan / Invois tidak dijumpai. Sila semak semula.',
          })
        );
      }
    } catch (err: any) {
      setSearchError(
        err.message ||
          pick({
            id: 'Gagal mencari data pesanan.',
            en: 'Failed to find order data.',
            zh: '查询订单数据失败。',
            ms: 'Gagal mencari data pesanan.',
          })
      );
    } finally {
      setIsSearchingOrder(false);
    }
  };

  const processFile = (file: File) => {
    const check = validateProofImageFileClient(file);
    if (!check.valid) {
      setSubmitError(
        check.reason === 'TOO_LARGE'
          ? pick({
              id: 'Ukuran foto terlalu besar. Maksimal 5MB.',
              en: 'Photo file size is too large. Maximum 5MB.',
              zh: '照片文件过大，最大限制 5MB。',
              ms: 'Saiz fail foto terlalu besar. Maksimum 5MB.',
            })
          : pick({
              id: 'Hanya file foto atau screenshot gambar transaksi yang diperbolehkan (bukan SVG/dokumen).',
              en: 'Only photo or screenshot image files of your transaction are allowed.',
              zh: '仅允许上传交易截图或照片文件（不支持 SVG/文档）。',
              ms: 'Hanya fail foto atau tangkap layar transaksi dibenarkan.',
            })
      );
      return;
    }

    setSubmitError(null);

    setImageFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setProofImageBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleSubmitProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) {
      setSubmitError(
        pick({
          id: 'Silakan masukkan dan pilih No. Order / Invoice terlebih dahulu.',
          en: 'Please enter and select Order / Invoice number first.',
          zh: '请先输入并查询订单号。',
          ms: 'Sila masukkan dan pilih No. Pesanan / Invois terlebih dahulu.',
        })
      );
      return;
    }

    if (!proofImageBase64) {
      setSubmitError(
        pick({
          id: 'Wajib mengunggah foto / screenshot struk bukti pembayaran.',
          en: 'Please upload a transfer receipt photo / screenshot.',
          zh: '必须上传付款凭证或转账截图。',
          ms: 'Wajib memuat naik foto / tangkap layar bukti pembayaran.',
        })
      );
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const isUsdtOrder = activeOrder.paymentCurrency === 'USDT' && (activeOrder.totalUsdt ?? 0) > 0;
    const amountVal = isUsdtOrder
      ? parseFloat(transferAmount.replace(/[^0-9.]/g, '')) || activeOrder.totalUsdt
      : parseInt(transferAmount.replace(/[^0-9]/g, ''), 10) || activeOrder.finalTotalIdr;

    try {
      const updatedOrder = await submitPaymentProof(activeOrder.id, {
        imageUrl: proofImageBase64,
        senderName: activeOrder.customerName || 'Pelanggan',
        senderBank: isUsdtOrder ? 'USDT (BEP20)' : 'QRIS Realtime',
        transferAmount: amountVal,
        customerCode:
          notes.trim() || (activeOrder.uniqueCode ? String(activeOrder.uniqueCode) : undefined),
        notes: notes.trim(),
      });

      setActiveOrder(updatedOrder);
      setSubmitSuccess(true);
      setIsSubmitting(false);

      if (onProofSubmitted && updatedOrder) {
        setTimeout(() => {
          onProofSubmitted(updatedOrder);
        }, 1500);
      }
    } catch (err: any) {
      console.error('Failed to submit proof:', err);
      setSubmitError(err.message || 'Gagal mengirim bukti pembayaran.');
      setIsSubmitting(false);
    }
  };

  const isOrderPaid = activeOrder?.status === 'PAID';

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="modal-content bg-white sm:rounded-2xl max-w-xl w-full min-h-[100dvh] sm:min-h-0 p-5 sm:p-7 shadow-[0_24px_60px_-16px_rgba(23,28,43,0.22)] border-0 sm:border border-[#E3DED5] relative">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 w-8 h-8 rounded-lg bg-[#F6F4EF] border border-[#E3DED5] text-[#747782] hover:text-[#171C2B] hover:border-[#CFC8BA] flex items-center justify-center transition-colors cursor-pointer z-10"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>

        {submitSuccess ? (
          /* SUCCESS STATE */
          <div className="text-center py-6 space-y-4">
            <div
              className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto ${
                isOrderPaid
                  ? 'bg-[#4D896A]/10 border-[#4D896A]/25 text-[#4D896A]'
                  : 'bg-[#F6F4EF] border-[#E3DED5] text-[#171C2B]'
              }`}
            >
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <span
                className={`inline-flex px-2.5 py-0.5 rounded-md text-[11px] font-medium ${
                  isOrderPaid
                    ? 'text-[#386B51] bg-[#4D896A]/10'
                    : 'text-[#171C2B] bg-[#E9E5DC]'
                }`}
              >
                {isOrderPaid
                  ? pick({
                      id: 'Pembayaran Terkonfirmasi (PAID)',
                      en: 'Payment Confirmed (PAID)',
                      zh: '付款已确认 (PAID)',
                      ms: 'Pembayaran Disahkan (PAID)',
                    })
                  : pick({
                      id: 'Menunggu Verifikasi Admin (PENDING)',
                      en: 'Awaiting Admin Verification (PENDING)',
                      zh: '等待管理员核验 (PENDING)',
                      ms: 'Menunggu Pengesahan Admin (PENDING)',
                    })}
              </span>
              <h3 className="font-display text-xl font-bold text-[#171C2B] tracking-[-0.02em] mt-3">
                {pick({
                  id: 'Bukti Pembayaran Berhasil Diunggah',
                  en: 'Payment Proof Uploaded Successfully',
                  zh: '付款凭证上传成功',
                  ms: 'Bukti Pembayaran Berjaya Dimuat Naik',
                })}
              </h3>
              <p className="text-xs text-[#747782] max-w-md mx-auto mt-1.5 leading-relaxed">
                {pick({ id: 'Bukti pembayaran untuk Order ', en: 'Payment proof for Order ', zh: '订单 ', ms: 'Bukti pembayaran untuk Pesanan ' })}
                <span className="font-semibold text-[#171C2B] font-mono">{activeOrder?.orderNumber}</span>{' '}
                {isOrderPaid
                  ? pick({
                      id: 'telah terkonfirmasi PAID.',
                      en: 'has been confirmed PAID.',
                      zh: '已确认付款 (PAID)。',
                      ms: 'telah disahkan PAID.',
                    })
                  : pick({
                      id: 'telah disimpan dengan status PENDING dan menunggu verifikasi admin.',
                      en: 'has been saved with status PENDING and is awaiting admin verification.',
                      zh: '已保存（状态 PENDING），正在等待管理员核验。',
                      ms: 'telah disimpan dengan status PENDING dan menunggu pengesahan admin.',
                    })}
              </p>
            </div>

            <div className="bg-[#F6F4EF]/70 rounded-xl p-4 border border-[#E3DED5] text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#747782]">Order ID</span>
                <span className="font-semibold font-mono text-[#171C2B]">{activeOrder?.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#747782]">
                  {pick({ id: 'Pelanggan', en: 'Customer', zh: '客户', ms: 'Pelanggan' })}
                </span>
                <span className="font-medium text-[#171C2B]">{activeOrder?.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#747782]">
                  {pick({ id: 'Nominal', en: 'Amount', zh: '金额', ms: 'Jumlah' })}
                </span>
                <div className="text-right">
                  <span className="font-semibold text-[#4D896A] font-mono tabular-nums block">
                    {activeOrder?.paymentCurrency === 'USDT' && activeOrder?.totalUsdt
                      ? formatUsdt(activeOrder.totalUsdt)
                      : formatPriceByLanguage(activeOrder?.finalTotalIdr || 0, language)}
                  </span>
                  {(activeOrder?.paymentCurrency === 'USDT' || language !== 'id') && (
                    <span className="text-[11px] text-[#747782] font-mono tabular-nums block">
                      ≈ {formatIdr(activeOrder?.finalTotalIdr || 0)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (onProofSubmitted && activeOrder) {
                  onProofSubmitted(activeOrder);
                } else {
                  onClose();
                }
              }}
              className="w-full h-11 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {isOrderPaid
                ? pick({
                    id: 'Lihat Kredensial Akun Saya',
                    en: 'View My Account Credentials',
                    zh: '查看我的账号凭据',
                    ms: 'Lihat Kredensial Akaun Saya',
                  })
                : pick({
                    id: 'Lihat Status Pesanan',
                    en: 'View Order Status',
                    zh: '查看订单状态',
                    ms: 'Lihat Status Pesanan',
                  })}
            </button>
          </div>
        ) : (
          /* FORM STATE */
          <div className="space-y-5">
            <div className="pr-8">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747782] mb-1">
                <UploadCloud className="w-3.5 h-3.5 text-[#C94B50]" />
                <span>
                  {pick({
                    id: 'Konfirmasi Pembayaran',
                    en: 'Payment Confirmation',
                    zh: '付款确认',
                    ms: 'Pengesahan Pembayaran',
                  })}
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-[#171C2B] tracking-[-0.02em]">
                {pick({
                  id: 'Unggah Bukti Pembayaran',
                  en: 'Upload Payment Receipt',
                  zh: '上传付款凭证',
                  ms: 'Muat Naik Bukti Pembayaran',
                })}
              </h3>
              <p className="text-xs text-[#747782] mt-1 leading-relaxed">
                {pick({
                  id: 'Sudah menyelesaikan pembayaran via QRIS atau USDT? Unggah screenshot struk di sini untuk verifikasi admin.',
                  en: 'Already paid via QRIS or USDT? Upload your receipt screenshot here for admin verification.',
                  zh: '已完成 QRIS 或 USDT 支付？请在此上传付款截图以供核验。',
                  ms: 'Sudah bayar melalui QRIS atau USDT? Muat naik tangkap layar resit di sini untuk pengesahan admin.',
                })}
              </p>
            </div>

            {/* Order Lookup */}
            <div className="p-4 bg-[#F6F4EF]/70 rounded-xl border border-[#E3DED5]">
              <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                {pick({
                  id: '1. Nomor Order / Invoice *',
                  en: '1. Order / Invoice Number *',
                  zh: '1. 订单号 / 发票号 *',
                  ms: '1. Nombor Pesanan / Invois *',
                })}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#747782] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Contoh: AIS-123456"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#E3DED5] rounded-xl focus:outline-none focus:border-[#171C2B] font-mono text-[#171C2B]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleSearchOrder()}
                  disabled={isSearchingOrder || !orderQuery.trim()}
                  className="h-10 px-4 bg-[#171C2B] hover:bg-[#232A3E] disabled:opacity-50 text-white text-xs font-medium rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  {isSearchingOrder ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <span>{pick({ id: 'Cek Order', en: 'Check Order', zh: '查询订单', ms: 'Semak' })}</span>
                  )}
                </button>
              </div>

              {searchError && (
                <div className="mt-2.5 p-2.5 bg-[#C94B50]/10 border border-[#C94B50]/25 rounded-lg text-xs text-[#9E3539] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#C94B50]" />
                  <span>{searchError}</span>
                </div>
              )}

              {activeOrder && (
                <div className="mt-3 p-3 bg-white rounded-xl border border-[#E3DED5] text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#171C2B]">{activeOrder.customerName}</span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#E9E5DC] text-[#171C2B]">
                      {activeOrder.status}
                    </span>
                  </div>
                  <div className="text-[#747782]">
                    {activeOrder.items.map((it) => it.product.name).join(', ')}
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-[#E3DED5]">
                    <span className="text-[#747782]">
                      {pick({ id: 'Total Tagihan', en: 'Amount Due', zh: '应付金额', ms: 'Jumlah Bayaran' })}
                    </span>
                    <span className="font-mono font-bold text-[#C94B50] tabular-nums">
                      {activeOrder.paymentCurrency === 'USDT' && activeOrder.totalUsdt
                        ? `${formatUsdt(activeOrder.totalUsdt)} (BEP20)`
                        : formatIdr(activeOrder.finalTotalIdr)}
                    </span>
                  </div>
                  {activeOrder.paymentMethodCode === 'USDT_BEP20' && (
                    <div className="text-[11px] font-mono text-[#747782] break-all pt-1">
                      Wallet BEP20: <strong className="text-[#171C2B]">{activeOrder.cryptoWalletAddress || USDT_BEP20_WALLET_ADDRESS}</strong>
                    </div>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleSubmitProof} className="space-y-4">
              {/* Dropzone */}
              <div>
                <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                  {pick({
                    id: '2. Foto / Screenshot Bukti Pembayaran *',
                    en: '2. Payment Receipt Photo / Screenshot *',
                    zh: '2. 付款回执截图 / 照片 *',
                    ms: '2. Foto / Tangkap Layar Bukti Bayaran *',
                  })}
                </label>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileInputChange}
                  accept={PROOF_FILE_INPUT_ACCEPT}
                  className="hidden"
                />

                {proofImageBase64 ? (
                  <div className="p-3 bg-[#F6F4EF]/70 rounded-xl border border-[#4D896A]/40 flex items-center gap-3">
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-white border border-[#E3DED5] shrink-0">
                      <img src={proofImageBase64} alt="Bukti Transfer" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-[#386B51] text-xs font-semibold">
                        <CheckCircle2 className="w-4 h-4 text-[#4D896A]" />
                        <span>{pick({ id: 'Foto siap dikirim', en: 'Photo ready', zh: '照片已就绪', ms: 'Foto sedia dihantar' })}</span>
                      </div>
                      <p className="text-[11px] text-[#747782] truncate font-mono mt-0.5">
                        {imageFileName || 'screenshot_pembayaran.png'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setProofImageBase64('');
                          setImageFileName('');
                        }}
                        className="text-[11px] text-[#C94B50] font-medium mt-1 inline-flex items-center gap-1 cursor-pointer hover:underline"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{pick({ id: 'Hapus & ganti', en: 'Remove & replace', zh: '删除并更换', ms: 'Padam & tukar' })}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-6 rounded-xl border border-dashed transition-colors text-center cursor-pointer flex flex-col items-center justify-center gap-2 ${
                      isDragging
                        ? 'border-[#C94B50] bg-[#C94B50]/5'
                        : 'border-[#CFC8BA] bg-[#F6F4EF]/40 hover:border-[#171C2B]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#E3DED5] text-[#171C2B] flex items-center justify-center">
                      <FileImage className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-[#171C2B] block">
                        {pick({
                          id: 'Pilih gambar atau tarik file ke sini',
                          en: 'Select image or drag file here',
                          zh: '点击选择或拖拽图片至此处',
                          ms: 'Pilih imej atau seret fail ke sini',
                        })}
                      </span>
                      <span className="text-[11px] text-[#747782] block mt-1">
                        {pick({ id: 'Maks. 5MB · Atau tekan ', en: 'Max 5MB · Or press ', zh: '最大 5MB · 或按 ', ms: 'Maks. 5MB · Atau tekan ' })}
                        <kbd className="px-1.5 py-0.5 bg-white border border-[#E3DED5] rounded text-[10px] font-mono text-[#171C2B]">Ctrl+V</kbd>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                  {activeOrder?.paymentCurrency === 'USDT'
                    ? pick({ id: 'Nominal Ditransfer (USDT) *', en: 'Transferred Amount (USDT) *', zh: '转账金额 (USDT) *', ms: 'Jumlah Dipindahkan (USDT) *' })
                    : pick({ id: 'Nominal Ditransfer (IDR) *', en: 'Transferred Amount (IDR) *', zh: '转账金额 (IDR) *', ms: 'Jumlah Dipindahkan (IDR) *' })}
                </label>
                <input
                  type="text"
                  required
                  placeholder={activeOrder?.paymentCurrency === 'USDT' ? 'Contoh: 5.12' : 'Contoh: 85240'}
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full h-10 px-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] font-mono focus:outline-none focus:border-[#171C2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                  {pick({ id: 'Catatan (Opsional)', en: 'Notes (Optional)', zh: '备注信息（选填）', ms: 'Nota (Pilihan)' })}
                </label>
                <textarea
                  rows={2}
                  placeholder={pick({
                    id: 'Contoh: Transfer dari BCA pukul 14:20',
                    en: 'e.g.: Transferred at 14:20',
                    zh: '例如：已于 14:20 完成转账',
                    ms: 'Contoh: Pindahan jam 14:20',
                  })}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] resize-none"
                />
              </div>

              {submitError && (
                <div className="p-3 bg-[#C94B50]/10 border border-[#C94B50]/25 rounded-xl flex items-center gap-2 text-xs text-[#9E3539] font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#C94B50]" />
                  <span>{submitError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !proofImageBase64}
                className="w-full h-11 rounded-xl bg-[#C94B50] hover:bg-[#B13B40] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{pick({ id: 'Mengirim Bukti...', en: 'Submitting...', zh: '正在提交...', ms: 'Menghantar...' })}</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>
                      {pick({
                        id: 'Kirim Bukti Pembayaran',
                        en: 'Submit Payment Receipt',
                        zh: '提交付款凭证',
                        ms: 'Hantar Bukti Pembayaran',
                      })}
                    </span>
                  </>
                )}
              </button>

              <div className="pt-3 border-t border-[#E3DED5] flex items-center justify-between text-xs text-[#747782]">
                <div className="flex items-center gap-2">
                  <Send className="w-3.5 h-3.5 text-[#171C2B]" />
                  <span>
                    {pick({ id: 'Butuh bantuan?', en: 'Need help?', zh: '需要协助？', ms: 'Perlukan bantuan?' })}
                  </span>
                </div>
                <a
                  href="https://t.me/buybitsofficial"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#171C2B] hover:text-[#C94B50] inline-flex items-center gap-1 transition-colors"
                >
                  <span>@buybitsofficial</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </form>
          </div>
        )}
      </div>
    </ModalPortal>
  );
};
