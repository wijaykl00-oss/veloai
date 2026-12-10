import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  ShieldCheck,
  Copy,
  Check,
  Clock,
  ArrowLeft,
  Lock,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Send,
  ExternalLink,
  Package,
  Download,
  UploadCloud,
  FileImage,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import {
  CartItem,
  Order,
  User,
  PaymentMethodCode,
  USDT_BEP20_WALLET_ADDRESS,
  USDT_BEP20_NETWORK,
} from '../types';
import { convertUsdToIdr, convertIdrToUsd, formatIdr, formatUsd, formatPriceByLanguage, ALL_PRODUCTS, FLASH_SALE_PRODUCTS } from '../data/products';
import { useExchangeRate, convertIdrToUsdt, formatUsdt } from '../services/currencyService';
import {
  createCheckoutOrder,
  syncOrderToServer,
  fulfillOrder,
  submitPaymentProof,
  validateProofImageFileClient,
  PROOF_FILE_INPUT_ACCEPT,
  computeCartSignature,
  getPendingCheckoutDraft,
  savePendingCheckoutDraft,
  getRemainingSecondsFromIso,
} from '../services/orderService';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { localizeProduct } from '../i18n/productTranslations';
import { ModalPortal } from './ModalPortal';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  currentUser: User | null;
  onOrderSuccess: (order: Order) => void;
}

const PAYMENT_SOURCES = [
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

const STORAGE_KEY_GENERATED_ACCOUNT = 'buybits_generated_account_v1';

function generateRandomAccount(): { email: string; password: string } {
  const num = Math.floor(Math.random() * 99) + 1;
  const email = `bitspur${num}@gmail.com`;

  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%';
  const all = upper + lower + digits;
  let pw =
    upper[Math.floor(Math.random() * upper.length)] +
    lower[Math.floor(Math.random() * lower.length)] +
    digits[Math.floor(Math.random() * digits.length)] +
    symbols[Math.floor(Math.random() * symbols.length)];
  for (let i = 0; i < 6; i++) {
    pw += all[Math.floor(Math.random() * all.length)];
  }
  const password = pw
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');

  return { email, password };
}

function getOrCreateGeneratedAccount(): { email: string; password: string } {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_GENERATED_ACCOUNT);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.email && parsed?.password && /^bitspur\d{1,2}@gmail\.com$/.test(parsed.email)) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
  }
  const fresh = generateRandomAccount();
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY_GENERATED_ACCOUNT, JSON.stringify(fresh));
    } catch {
      // ignore storage errors
    }
  }
  return fresh;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  currentUser,
  onOrderSuccess,
}) => {
  const { language, t } = useLanguage();
  const { rate: currentExchangeRate, rates } = useExchangeRate();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const [step, setStep] = useState<'form' | 'payment' | 'upload'>('form');
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [emailMode, setEmailMode] = useState<'use_mine' | 'create_new'>('use_mine');
  const [generatedAccount] = useState<{ email: string; password: string }>(() => getOrCreateGeneratedAccount());
  const [copiedField, setCopiedField] = useState<'email' | 'password' | 'wallet' | 'usdt_amount' | null>(null);
  const [customerWhatsApp, setCustomerWhatsApp] = useState(currentUser?.phone || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>('QRIS');

  const [isLoadingCheckout, setIsLoadingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // 3-digit unique code for automated verification (e.g. 872 -> 17.872)
  const [uniqueCode, setUniqueCode] = useState<number>(() => Math.floor(100 + Math.random() * 900));

  // Active Order Details
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [qrisPayload, setQrisPayload] = useState<string>('');
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [timeLeft, setTimeLeft] = useState(900); // 15 minutes in seconds

  // Payment Proof Upload States
  const [proofImage, setProofImage] = useState<string>('');
  const [proofFileName, setProofFileName] = useState<string>('');
  const [senderAccountName, setSenderAccountName] = useState('');
  const [senderSource, setSenderSource] = useState('BCA');
  const [customSource, setCustomSource] = useState('');
  const [proofError, setProofError] = useState<string | null>(null);
  const [isDraggingProof, setIsDraggingProof] = useState(false);
  const proofFileInputRef = useRef<HTMLInputElement | null>(null);
  const hasHydratedRef = useRef(false);

  const cartSignature = computeCartSignature(items);

  // Restore saved checkout draft / unpaid order when opening or when returning from payment app reload
  useEffect(() => {
    if (!isOpen) {
      hasHydratedRef.current = false;
      return;
    }

    const draft = getPendingCheckoutDraft();
    setCheckoutError(null);
    setIsVerifyingPayment(false);
    setProofImage('');
    setProofFileName('');
    setProofError(null);
    setCopiedField(null);

    if (draft) {
      if (draft.customerName) setCustomerName(draft.customerName);
      if (draft.customerEmail) setCustomerEmail(draft.customerEmail);
      if (draft.emailMode) setEmailMode(draft.emailMode);
      if (draft.customerWhatsApp) setCustomerWhatsApp(draft.customerWhatsApp);
      if (draft.paymentMethod) setPaymentMethod(draft.paymentMethod);
      setSenderAccountName(draft.customerName || currentUser?.name || '');

      if (draft.cartSignature === cartSignature) {
        if (draft.uniqueCode >= 100 && draft.uniqueCode <= 999) {
          setUniqueCode(draft.uniqueCode);
        }
        if ((draft.step === 'payment' || draft.step === 'upload') && draft.activeOrder) {
          setActiveOrder(draft.activeOrder);
          setQrisPayload(draft.qrisPayload || draft.activeOrder.qrisPayload || '');
          setTimeLeft(getRemainingSecondsFromIso(draft.activeOrder.expiresAt, 900));
          setStep(draft.step);
        } else {
          setActiveOrder(draft.activeOrder || null);
          setQrisPayload(draft.qrisPayload || '');
          setStep('form');
          setTimeLeft(900);
        }
      } else {
        // Cart items changed: keep customer contact info & method, reset order invoice
        setStep('form');
        setActiveOrder(null);
        setQrisPayload('');
        setTimeLeft(900);
        setUniqueCode(Math.floor(100 + Math.random() * 900));
      }
    } else {
      setStep('form');
      setActiveOrder(null);
      setQrisPayload('');
      setTimeLeft(900);
      setSenderAccountName(customerName || currentUser?.name || '');
      setUniqueCode(Math.floor(100 + Math.random() * 900));
      setEmailMode('use_mine');
      setPaymentMethod('QRIS');
    }

    hasHydratedRef.current = true;
  }, [isOpen, cartSignature]);

  // Persist form inputs & unpaid order continuously so phone browser reloads never lose progress
  useEffect(() => {
    if (!isOpen || !hasHydratedRef.current || items.length === 0) return;

    savePendingCheckoutDraft({
      cartSignature,
      step,
      customerName,
      customerEmail,
      emailMode,
      customerWhatsApp,
      paymentMethod,
      uniqueCode,
      activeOrder,
      qrisPayload,
      updatedAt: Date.now(),
    });
  }, [
    isOpen,
    cartSignature,
    step,
    customerName,
    customerEmail,
    emailMode,
    customerWhatsApp,
    paymentMethod,
    uniqueCode,
    activeOrder,
    qrisPayload,
    items.length,
  ]);

  useEffect(() => {
    if (currentUser) {
      if (!customerName) setCustomerName(currentUser.name);
      if (!customerEmail) setCustomerEmail(currentUser.email);
      if (!customerWhatsApp && currentUser.phone) setCustomerWhatsApp(currentUser.phone);
      if (!senderAccountName) setSenderAccountName(currentUser.name);
    }
  }, [currentUser]);

  // Support paste from clipboard in payment/upload steps
  useEffect(() => {
    if (!isOpen || (step !== 'payment' && step !== 'upload')) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (blob) {
            handleProcessProofFile(blob);
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [isOpen, step]);

  // Payment Countdown Timer derived from real expiresAt timestamp (accurate even after switching apps)
  useEffect(() => {
    if ((step !== 'payment' && step !== 'upload') || !activeOrder) return;
    const syncRemaining = () => {
      setTimeLeft(getRemainingSecondsFromIso(activeOrder.expiresAt, 900));
    };
    syncRemaining();
    const timer = setInterval(syncRemaining, 1000);
    return () => clearInterval(timer);
  }, [step, activeOrder]);

  if (!isOpen || items.length === 0) return null;

  const baseTotalIdr = items.reduce(
    (sum, item) => sum + ((item.product.selectedTier?.price ?? item.product.priceIdr ?? convertUsdToIdr(item.finalPriceUsd)) * item.quantity),
    0
  );
  const isUsdtSelected = paymentMethod === 'USDT_BEP20';
  // Guarantee the last 3 digits strictly match uniqueCode for QRIS; for USDT BEP20 use exact converted amount
  const baseThousands = Math.floor(baseTotalIdr / 1000) * 1000;
  const previewFinalTotalIdr = isUsdtSelected ? Math.round(baseTotalIdr) : baseThousands + uniqueCode;
  const previewTotalUsdt = convertIdrToUsdt(baseTotalIdr);
  const totalUsd = convertIdrToUsd(previewFinalTotalIdr);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formatTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const handleCopyAccountField = (
    field: 'email' | 'password' | 'wallet' | 'usdt_amount',
    value: string
  ) => {
    navigator.clipboard.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveEmail =
      emailMode === 'create_new'
        ? generatedAccount.email
        : customerEmail.trim().toLowerCase();

    if (!effectiveEmail || !effectiveEmail.includes('@')) {
      setCheckoutError(
        pick({
          id: 'Silakan masukkan alamat email yang valid',
          en: 'Please enter a valid email address',
          zh: '请输入有效的电子邮箱地址',
          ms: 'Sila masukkan alamat e-mel yang sah',
        })
      );
      return;
    }

    setIsLoadingCheckout(true);
    setCheckoutError(null);

    try {
      // Create fresh Checkout Order for selected payment method (Dynamic QRIS or USDT BEP20)
      const result = createCheckoutOrder({
        customerName: customerName.trim() || 'Pelanggan Buybits',
        customerEmail: effectiveEmail,
        customerWhatsApp: customerWhatsApp.trim(),
        items,
        uniqueCode,
        paymentMethodCode: paymentMethod,
      });

      // Sync to backend DB right away so order appears permanently in Admin Dashboard & Lacak Pesanan
      const syncedOrder = await syncOrderToServer(result.order);

      setActiveOrder(syncedOrder);
      setQrisPayload(syncedOrder.qrisPayload || result.qrisPayload);
      setTimeLeft(getRemainingSecondsFromIso(syncedOrder.expiresAt, 900));
      setStep('payment');

      // Persist immediately so leaving the app/tab on mobile keeps this unpaid order
      savePendingCheckoutDraft({
        cartSignature,
        step: 'payment',
        customerName,
        customerEmail,
        emailMode,
        customerWhatsApp,
        paymentMethod,
        uniqueCode: syncedOrder.uniqueCode,
        activeOrder: syncedOrder,
        qrisPayload: syncedOrder.qrisPayload || result.qrisPayload,
        updatedAt: Date.now(),
      });
    } catch (err: any) {
      console.error('Checkout error:', err);
      setCheckoutError(
        err.message ||
          pick({
            id: 'Terjadi kesalahan saat memproses checkout.',
            en: 'An error occurred while processing checkout.',
            zh: '处理结算时发生错误。',
            ms: 'Ralat berlaku semasa memproses pembayaran.',
          })
      );
    } finally {
      setIsLoadingCheckout(false);
    }
  };

  const handleProcessProofFile = (file: File) => {
    const check = validateProofImageFileClient(file);
    if (!check.valid) {
      setProofError(
        check.reason === 'TOO_LARGE'
          ? pick({
              id: 'Ukuran foto terlalu besar. Maksimal 5MB.',
              en: 'Photo size is too large. Maximum 5MB.',
              zh: '照片文件过大，最大限制 5MB。',
              ms: 'Saiz foto terlalu besar. Maksimum 5MB.',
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

    setProofFileName(file.name);
    setProofError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setProofImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleProcessProofFile(file);
    }
  };

  const handleProofDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingProof(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleProcessProofFile(file);
    }
  };

  const handleConfirmPayment = async () => {
    if (!activeOrder) return;

    if (!proofImage) {
      setProofError(
        pick({
          id: 'Wajib mengunggah foto atau screenshot bukti transfer sebelum menyelesaikan pesanan.',
          en: 'Please upload a transfer receipt photo or screenshot before completing the order.',
          zh: '完成订单前必须上传转账截图或付款回执。',
          ms: 'Wajib memuat naik foto atau tangkap layar bukti pemindahan sebelum menyelesaikan pesanan.',
        })
      );
      return;
    }

    setIsVerifyingPayment(true);
    setProofError(null);

    try {
      const isOrderUsdt = activeOrder.paymentMethodCode === 'USDT_BEP20';
      const updatedOrder = await submitPaymentProof(activeOrder.id, {
        imageUrl: proofImage,
        senderName: activeOrder.customerName || 'Pelanggan',
        senderBank: isOrderUsdt ? 'USDT (BEP20)' : 'QRIS Realtime',
        transferAmount: isOrderUsdt ? activeOrder.totalUsdt : activeOrder.finalTotalIdr,
        customerCode: activeOrder.uniqueCode ? String(activeOrder.uniqueCode) : undefined,
        notes: isOrderUsdt ? `Checkout USDT (BEP20) via web` : `Checkout QRIS via web`,
      });

      setIsVerifyingPayment(false);
      onOrderSuccess(updatedOrder);
    } catch (err: any) {
      setIsVerifyingPayment(false);
      setProofError(
        err?.message ||
          pick({
            id: 'Bukti transfer ditolak. Pastikan foto struk jelas dan sesuai nominal pesanan.',
            en: 'Transfer receipt rejected. Please upload a clear receipt matching the order amount.',
            zh: '付款凭证被拒绝，请上传清晰且金额相符的转账截图。',
            ms: 'Bukti pemindahan ditolak. Sila muat naik resit yang jelas dan sepadan dengan jumlah pesanan.',
          })
      );
    }
  };

  const currentStepIndex = step === 'form' ? 1 : step === 'payment' ? 2 : 3;

  const checkoutSteps = [
    {
      num: 1,
      label: pick({ id: 'Informasi', en: 'Details', zh: '信息', ms: 'Maklumat' }),
    },
    {
      num: 2,
      label: pick({ id: 'Pembayaran', en: 'Payment', zh: '支付', ms: 'Bayaran' }),
    },
    {
      num: 3,
      label: pick({ id: 'Konfirmasi', en: 'Confirm', zh: '确认', ms: 'Pengesahan' }),
    },
  ];

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="modal-content bg-white sm:rounded-2xl max-w-xl w-full min-h-[100dvh] sm:min-h-0 p-5 sm:p-7 shadow-[0_24px_60px_-16px_rgba(23,28,43,0.22)] border-0 sm:border border-[#E3DED5] relative">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 w-8 h-8 rounded-lg bg-[#F6F4EF] border border-[#E3DED5] text-[#747782] hover:text-[#171C2B] hover:border-[#CFC8BA] flex items-center justify-center transition-colors duration-150 cursor-pointer z-10"
          aria-label="Close checkout"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Clean 3-Step Checkout Progress Bar */}
        <div className="mb-6 pr-10">
          <div className="flex items-center gap-2 text-xs">
            {checkoutSteps.map((st, idx) => {
              const isActive = currentStepIndex === st.num;
              const isCompleted = currentStepIndex > st.num;
              return (
                <React.Fragment key={st.num}>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center tabular-nums ${
                        isCompleted
                          ? 'bg-[#4D896A] text-white'
                          : isActive
                          ? 'bg-[#171C2B] text-white'
                          : 'bg-[#E9E5DC] text-[#747782]'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3 h-3" /> : st.num}
                    </span>
                    <span
                      className={`font-medium ${
                        isActive
                          ? 'text-[#171C2B]'
                          : isCompleted
                          ? 'text-[#386B51]'
                          : 'text-[#747782]'
                      }`}
                    >
                      {st.label}
                    </span>
                  </div>
                  {idx < checkoutSteps.length - 1 && (
                    <div
                      className={`flex-1 h-px max-w-[32px] ${
                        isCompleted ? 'bg-[#4D896A]' : 'bg-[#E3DED5]'
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {step === 'form' ? (
          /* STEP 1: Customer Details, Account Mode & Payment Method */
          <div>
            <div className="mb-5">
              <h3 className="font-display text-xl font-bold text-[#171C2B] tracking-[-0.02em]">
                {pick({
                  id: 'Informasi Pemesanan',
                  en: 'Order & Delivery Information',
                  zh: '订单与发货信息',
                  ms: 'Maklumat Pesanan & Penghantaran',
                })}
              </h3>
              <p className="text-xs text-[#747782] mt-1 leading-relaxed">
                {pick({
                  id: 'Kredensial akun akan dikirim ke alamat email yang Anda masukkan setelah pembayaran diverifikasi.',
                  en: 'Account credentials will be delivered to this email address once payment is verified.',
                  zh: '付款核验后，账号凭据将发送至下方填写的电子邮箱。',
                  ms: 'Kredensial akaun akan dihantar ke alamat e-mel ini selepas bayaran disahkan.',
                })}
              </p>
            </div>

            {/* Product Summary */}
            <div className="mb-5 p-3.5 bg-[#F6F4EF]/70 rounded-xl border border-[#E3DED5]">
              <span className="text-[11px] font-medium text-[#747782] block mb-2.5">
                {pick({
                  id: `Ringkasan Produk (${items.length} item)`,
                  en: `Order Summary (${items.length} items)`,
                  zh: `已选商品 (${items.length} 件)`,
                  ms: `Ringkasan Produk (${items.length} item)`,
                })}
              </span>
              <div className="space-y-2 max-h-36 overflow-y-auto slim-scrollbar pr-1">
                {items.map((item, idx) => {
                  const catalogProduct =
                    FLASH_SALE_PRODUCTS.find((p) => p.id === item.product.id) ||
                    ALL_PRODUCTS.find((p) => p.id === item.product.id) ||
                    item.product;
                  const locProd = localizeProduct(catalogProduct, language);
                  const itemBaseIdr =
                    item.product.selectedTier?.price ??
                    item.finalPriceIdr ??
                    catalogProduct.priceIdr ??
                    item.product.priceIdr ??
                    convertUsdToIdr(item.finalPriceUsd);

                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-[#E3DED5] text-xs gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BrandLogo
                          brand={item.product.brand}
                          size="sm"
                          imageUrl={catalogProduct.imageUrl}
                          className="rounded-lg border border-[#E3DED5]"
                        />
                        <div className="min-w-0">
                          <h5 className="font-display font-semibold text-[#171C2B] text-xs truncate">
                            {locProd.name}
                          </h5>
                          <span className="text-[11px] text-[#747782] block">
                            Qty {item.quantity} · {item.product.selectedTier?.label || locProd.durationBadge}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-semibold text-[#171C2B] tabular-nums block">
                          {formatPriceByLanguage(itemBaseIdr * item.quantity, language)}
                        </span>
                        {item.quantity > 1 && (
                          <span className="text-[10px] text-[#747782] tabular-nums block">
                            {formatPriceByLanguage(itemBaseIdr, language)} / item
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {checkoutError && (
              <div className="mb-4 p-3 bg-[#C94B50]/10 border border-[#C94B50]/25 rounded-xl flex items-center gap-2.5 text-xs text-[#9E3539] font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#C94B50]" />
                <span>{checkoutError}</span>
              </div>
            )}

            <form onSubmit={handleProceedToPayment} className="space-y-4">
              {/* Customer Fields */}
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                    {t('checkout.full_name')}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={pick({
                      id: 'Nama lengkap Anda',
                      en: 'Your full name',
                      zh: '您的姓名',
                      ms: 'Nama penuh anda',
                    })}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full h-10 px-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                    {pick({
                      id: 'Alamat Email (Penerima Kredensial) *',
                      en: 'Email Address (For Credentials) *',
                      zh: '电子邮箱（用于接收账号凭据）*',
                      ms: 'Alamat E-mel (Penerima Kredensial) *',
                    })}
                  </label>

                  {/* Account Option Toggle */}
                  <div className="grid grid-cols-2 gap-2 mb-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('use_mine');
                        setCheckoutError(null);
                      }}
                      className={`h-9 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer flex items-center justify-center ${
                        emailMode === 'use_mine'
                          ? 'bg-[#171C2B] text-white border-[#171C2B]'
                          : 'bg-[#F6F4EF] text-[#171C2B] border-[#E3DED5] hover:bg-[#E9E5DC]'
                      }`}
                    >
                      {pick({
                        id: 'Pakai Email Saya',
                        en: 'Use My Email',
                        zh: '使用我的邮箱',
                        ms: 'Guna E-mel Saya',
                      })}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('create_new');
                        setCheckoutError(null);
                      }}
                      className={`h-9 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        emailMode === 'create_new'
                          ? 'bg-[#171C2B] text-white border-[#171C2B]'
                          : 'bg-[#F6F4EF] text-[#171C2B] border-[#E3DED5] hover:bg-[#E9E5DC]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {pick({
                          id: 'Buat Akun Baru',
                          en: 'Create New Account',
                          zh: '创建新账号',
                          ms: 'Buat Akaun Baru',
                        })}
                      </span>
                    </button>
                  </div>

                  {emailMode === 'use_mine' ? (
                    <input
                      type="email"
                      required
                      placeholder="nama@email.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full h-10 px-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors"
                    />
                  ) : (
                    <div className="p-3.5 bg-[#F6F4EF] border border-[#E3DED5] rounded-xl space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#171C2B]">
                        <Lock className="w-3.5 h-3.5 text-[#4D896A] shrink-0" />
                        <span className="truncate">
                          {(() => {
                            const productNames = items
                              .map((item) => localizeProduct(item.product, language).name)
                              .join(', ');
                            return pick({
                              id: `Akun baru untuk ${productNames}`,
                              en: `New account for ${productNames}`,
                              zh: `${productNames} 专属账号`,
                              ms: `Akaun baharu untuk ${productNames}`,
                            });
                          })()}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-[#E3DED5]">
                          <div className="min-w-0">
                            <span className="text-[10px] text-[#747782] block">Email</span>
                            <span className="text-xs font-medium text-[#171C2B] font-mono truncate block">
                              {generatedAccount.email}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyAccountField('email', generatedAccount.email)}
                            className="px-2.5 py-1 rounded-lg bg-[#F6F4EF] hover:bg-[#E9E5DC] border border-[#E3DED5] text-[11px] font-medium text-[#171C2B] flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            {copiedField === 'email' ? (
                              <>
                                <Check className="w-3 h-3 text-[#4D896A]" />
                                <span>{pick({ id: 'Disalin', en: 'Copied', zh: '已复制', ms: 'Disalin' })}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>{pick({ id: 'Salin', en: 'Copy', zh: '复制', ms: 'Salin' })}</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-[#E3DED5]">
                          <div className="min-w-0">
                            <span className="text-[10px] text-[#747782] block">Password</span>
                            <span className="text-xs font-medium text-[#C94B50] font-mono truncate block">
                              {generatedAccount.password}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyAccountField('password', generatedAccount.password)}
                            className="px-2.5 py-1 rounded-lg bg-[#F6F4EF] hover:bg-[#E9E5DC] border border-[#E3DED5] text-[11px] font-medium text-[#171C2B] flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            {copiedField === 'password' ? (
                              <>
                                <Check className="w-3 h-3 text-[#4D896A]" />
                                <span>{pick({ id: 'Disalin', en: 'Copied', zh: '已复制', ms: 'Disalin' })}</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>{pick({ id: 'Salin', en: 'Copy', zh: '复制', ms: 'Salin' })}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      <p className="text-[11px] text-[#747782]">
                        {pick({
                          id: 'Simpan email dan password di atas untuk login ke akun Anda.',
                          en: 'Save the email and password above to sign into your account.',
                          zh: '请保存上方生成的邮箱与密码以便登录。',
                          ms: 'Simpan e-mel dan kata laluan di atas untuk log masuk.',
                        })}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#171C2B] mb-1.5">
                    {pick({
                      id: 'Nomor WhatsApp (Opsional)',
                      en: 'WhatsApp Number (Optional)',
                      zh: 'WhatsApp 号码（选填）',
                      ms: 'Nombor WhatsApp (Pilihan)',
                    })}
                  </label>
                  <input
                    type="tel"
                    placeholder="08123456789"
                    value={customerWhatsApp}
                    onChange={(e) => setCustomerWhatsApp(e.target.value)}
                    className="w-full h-10 px-3.5 text-sm bg-white border border-[#E3DED5] rounded-xl text-[#171C2B] placeholder:text-[#747782]/70 focus:outline-none focus:border-[#171C2B] focus:ring-2 focus:ring-[#171C2B]/10 transition-colors"
                  />
                </div>
              </div>

              {/* Payment Method Selection */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-medium text-[#171C2B]">
                  {pick({
                    id: 'Metode Pembayaran',
                    en: 'Payment Method',
                    zh: '选择付款方式',
                    ms: 'Kaedah Pembayaran',
                  })}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('QRIS')}
                    className={`py-3 px-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      !isUsdtSelected
                        ? 'bg-[#F6F4EF] border-[#171C2B] ring-1 ring-[#171C2B]'
                        : 'bg-white border-[#E3DED5] hover:border-[#CFC8BA]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#171C2B] block">QRIS Dinamis</span>
                    <span className="text-[11px] text-[#747782] block mt-0.5">
                      {pick({ id: 'Semua e-wallet & bank', en: 'Indonesian banks & e-wallets', zh: '支持 QRIS / Alipay+', ms: 'Semua e-dompet & bank' })}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('USDT_BEP20')}
                    className={`py-3 px-4 rounded-xl border text-left transition-colors cursor-pointer ${
                      isUsdtSelected
                        ? 'bg-[#F6F4EF] border-[#171C2B] ring-1 ring-[#171C2B]'
                        : 'bg-white border-[#E3DED5] hover:border-[#CFC8BA]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#171C2B] block">USDT (BEP20)</span>
                    <span className="text-[11px] text-[#747782] block mt-0.5">BNB Smart Chain</span>
                  </button>
                </div>
              </div>

              {/* Transparent Price Breakdown */}
              <div className="bg-[#F6F4EF]/70 rounded-xl p-4 border border-[#E3DED5] space-y-2 text-xs">
                <div className="flex justify-between text-[#747782]">
                  <span>
                    {pick({
                      id: `Subtotal (${items.length} item)`,
                      en: `Subtotal (${items.length} items)`,
                      zh: `商品小计 (${items.length} 件)`,
                      ms: `Subjumlah (${items.length} item)`,
                    })}
                  </span>
                  <span className="font-medium text-[#171C2B] tabular-nums">
                    {isUsdtSelected ? formatUsdt(previewTotalUsdt) : formatPriceByLanguage(baseTotalIdr, language)}
                  </span>
                </div>

                {isUsdtSelected ? (
                  <div className="flex justify-between text-[#747782]">
                    <span>
                      {pick({
                        id: 'Biaya Layanan',
                        en: 'Service Fee',
                        zh: '服务费',
                        ms: 'Caj Perkhidmatan',
                      })}
                    </span>
                    <span className="font-medium text-[#4D896A]">
                      {pick({ id: 'Gratis (0 USDT)', en: 'Free (0 USDT)', zh: '免费 (0 USDT)', ms: 'Percuma (0 USDT)' })}
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between text-[#747782]">
                    <span>
                      {pick({
                        id: 'Biaya Layanan (Kode Unik)',
                        en: 'Service Fee (Unique Code)',
                        zh: '服务费（核验尾数）',
                        ms: 'Caj Perkhidmatan (Kod Unik)',
                      })}
                    </span>
                    <span className="font-medium text-[#171C2B] tabular-nums">
                      +{formatPriceByLanguage(uniqueCode, language)}
                    </span>
                  </div>
                )}

                {(!isUsdtSelected && language !== 'id') && (
                  <div className="flex justify-between text-[#747782]">
                    <span>
                      {pick({
                        id: 'Total QRIS (IDR)',
                        en: 'QRIS Amount (IDR)',
                        zh: 'QRIS 扫码金额 (IDR)',
                        ms: 'Jumlah QRIS (IDR)',
                      })}
                    </span>
                    <span className="font-medium text-[#171C2B] tabular-nums">
                      {formatIdr(previewFinalTotalIdr)}
                    </span>
                  </div>
                )}

                {isUsdtSelected && (
                  <div className="flex justify-between text-[#747782]">
                    <span>
                      {pick({
                        id: 'Kurs Konversi',
                        en: 'Conversion Rate',
                        zh: '折算汇率',
                        ms: 'Kadar Tukaran',
                      })}
                    </span>
                    <span className="tabular-nums text-[#171C2B] font-medium">
                      1 USDT ≈ {formatIdr(currentExchangeRate)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-baseline pt-3 border-t border-[#E3DED5]">
                  <span className="text-sm font-semibold text-[#171C2B] font-display">
                    {pick({
                      id: 'Total Pembayaran',
                      en: 'Total Payment',
                      zh: '应付总金额',
                      ms: 'Jumlah Bayaran',
                    })}
                  </span>
                  <div className="text-right">
                    <span className="text-lg font-bold text-[#C94B50] tabular-nums block">
                      {isUsdtSelected
                        ? formatUsdt(previewTotalUsdt)
                        : formatPriceByLanguage(previewFinalTotalIdr, language)}
                    </span>
                    {(isUsdtSelected || language !== 'id') && (
                      <span className="text-[11px] text-[#747782] tabular-nums block">
                        ≈ {formatIdr(previewFinalTotalIdr)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoadingCheckout}
                className="w-full h-12 rounded-xl bg-[#C94B50] hover:bg-[#B13B40] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer disabled:opacity-50 shadow-[0_1px_2px_rgba(201,75,80,0.2)]"
              >
                {isLoadingCheckout ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>
                      {isUsdtSelected
                        ? pick({
                            id: 'Menyiapkan Wallet USDT...',
                            en: 'Preparing USDT Wallet...',
                            zh: '正在准备 USDT 钱包...',
                            ms: 'Menyediakan Dompet USDT...',
                          })
                        : pick({
                            id: 'Membuat QRIS Dinamis...',
                            en: 'Generating Dynamic QRIS...',
                            zh: '正在生成动态 QRIS...',
                            ms: 'Menjana QRIS Dinamik...',
                          })}
                    </span>
                  </>
                ) : (
                  <span>
                    {isUsdtSelected
                      ? pick({
                          id: 'Lanjut ke Pembayaran USDT (BEP20)',
                          en: 'Continue to USDT (BEP20) Payment',
                          zh: '继续使用 USDT (BEP20) 付款',
                          ms: 'Teruskan ke Bayaran USDT (BEP20)',
                        })
                      : pick({
                          id: 'Lanjut ke Pembayaran QRIS',
                          en: 'Continue to Dynamic QRIS Payment',
                          zh: '继续前往 QRIS 扫码支付',
                          ms: 'Teruskan ke Bayaran QRIS',
                        })}
                  </span>
                )}
              </button>
            </form>
          </div>
        ) : step === 'payment' ? (
          /* STEP 2: Dynamic QRIS / USDT Payment Screen */
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep('form')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747782] hover:text-[#171C2B] cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  {pick({
                    id: 'Ubah Data',
                    en: 'Edit Details',
                    zh: '修改信息',
                    ms: 'Ubah Maklumat',
                  })}
                </span>
              </button>

              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C94B50] bg-[#C94B50]/10 px-3 py-1 rounded-lg tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {pick({
                    id: 'Sisa waktu',
                    en: 'Expires in',
                    zh: '剩余时间',
                    ms: 'Baki masa',
                  })}{' '}
                  {formatTime}
                </span>
              </div>
            </div>

            {timeLeft === 0 && (
              <div className="p-3 rounded-xl bg-[#C94B50]/10 border border-[#C94B50]/25 flex items-center justify-between gap-3 text-xs">
                <span className="text-[#9E3539] font-medium">
                  {pick({
                    id: 'Waktu pembayaran habis. Silakan buat ulang tagihan.',
                    en: 'Payment window expired. Please generate a new invoice.',
                    zh: '支付已超时，请重新生成账单。',
                    ms: 'Masa pembayaran tamat. Sila buat invois baharu.',
                  })}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveOrder(null);
                    setQrisPayload('');
                    setUniqueCode(Math.floor(100 + Math.random() * 900));
                    setStep('form');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#C94B50] text-white font-medium shrink-0 cursor-pointer"
                >
                  {pick({ id: 'Buat Ulang', en: 'Recreate', zh: '重新生成', ms: 'Buat Semula' })}
                </button>
              </div>
            )}

            {/* Payment Card */}
            {activeOrder?.paymentMethodCode === 'USDT_BEP20' ? (
              <div className="bg-[#F6F4EF]/70 rounded-2xl border border-[#E3DED5] p-5 flex flex-col items-center text-center space-y-4">
                <div className="w-full flex items-center justify-between pb-3 border-b border-[#E3DED5] text-xs">
                  <span className="font-mono font-semibold text-[#171C2B]">
                    #{activeOrder?.orderNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#4D896A]/10 text-[#386B51] font-medium">
                    USDT · BEP20
                  </span>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-[#E3DED5] max-w-[230px] w-full flex flex-col items-center">
                  <img
                    src="/foto/usdt-bep20.png"
                    alt="QR Wallet USDT (BEP20) BuyBitsOfficial"
                    className="w-full h-auto max-w-[190px] aspect-square object-contain rounded-lg"
                  />
                </div>

                <div className="w-full space-y-2.5 text-left">
                  <div className="px-3 py-2 bg-white border border-[#E3DED5] rounded-xl text-xs text-[#171C2B] text-center">
                    {pick({
                      id: `Kirim hanya melalui jaringan ${USDT_BEP20_NETWORK}`,
                      en: `Send only via ${USDT_BEP20_NETWORK} network`,
                      zh: `请务必仅使用 ${USDT_BEP20_NETWORK} 网络转账`,
                      ms: `Hantar hanya melalui rangkaian ${USDT_BEP20_NETWORK}`,
                    })}
                  </div>

                  <div className="bg-white rounded-xl p-3 border border-[#E3DED5]">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-medium text-[#747782]">
                        {pick({
                          id: 'Alamat Wallet USDT (BEP20)',
                          en: 'USDT (BEP20) Wallet Address',
                          zh: 'USDT (BEP20) 收款地址',
                          ms: 'Alamat Dompet USDT (BEP20)',
                        })}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyAccountField(
                            'wallet',
                            activeOrder.cryptoWalletAddress || USDT_BEP20_WALLET_ADDRESS
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-[#F6F4EF] hover:bg-[#E9E5DC] text-[11px] font-medium text-[#171C2B] flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === 'wallet' ? (
                          <>
                            <Check className="w-3 h-3 text-[#4D896A]" />
                            <span>{pick({ id: 'Disalin', en: 'Copied', zh: '已复制', ms: 'Disalin' })}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>{pick({ id: 'Salin', en: 'Copy', zh: '复制', ms: 'Salin' })}</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="font-mono text-xs text-[#171C2B] break-all select-all">
                      {activeOrder.cryptoWalletAddress || USDT_BEP20_WALLET_ADDRESS}
                    </div>
                  </div>
                </div>

                <div className="w-full bg-white rounded-xl p-4 border border-[#E3DED5] text-center">
                  <span className="text-[11px] text-[#747782] block">
                    {pick({
                      id: 'Nominal Tepat (USDT)',
                      en: 'Exact Amount (USDT)',
                      zh: '应付准确金额 (USDT)',
                      ms: 'Jumlah Tepat (USDT)',
                    })}
                  </span>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <span className="text-2xl font-bold text-[#171C2B] font-mono tabular-nums">
                      {formatUsdt(activeOrder.totalUsdt || 0)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyAccountField(
                          'usdt_amount',
                          Number(activeOrder.totalUsdt || 0).toFixed(2)
                        )
                      }
                      className="px-2 py-1 rounded-lg bg-[#F6F4EF] hover:bg-[#E9E5DC] text-[11px] font-medium text-[#171C2B] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'usdt_amount' ? (
                        <Check className="w-3 h-3 text-[#4D896A]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>
                        {copiedField === 'usdt_amount'
                          ? pick({ id: 'Disalin', en: 'Copied', zh: '已复制', ms: 'Disalin' })
                          : pick({ id: 'Salin', en: 'Copy', zh: '复制', ms: 'Salin' })}
                      </span>
                    </button>
                  </div>
                  <div className="mt-1 text-xs text-[#747782] tabular-nums">
                    ≈ {formatIdr(activeOrder.finalTotalIdr || 0)}
                  </div>
                </div>
              </div>
            ) : (
              /* Dynamic QRIS Card */
              <div className="bg-[#F6F4EF]/70 rounded-2xl border border-[#E3DED5] p-5 flex flex-col items-center text-center space-y-4">
                <div className="w-full flex items-center justify-between pb-3 border-b border-[#E3DED5] text-xs">
                  <div className="text-left">
                    <span className="font-mono font-semibold text-[#171C2B] block">
                      #{activeOrder?.orderNumber}
                    </span>
                    <span className="text-[11px] text-[#747782]">Toko Kelontong · QRIS</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-white border border-[#E3DED5] text-[11px] font-medium text-[#171C2B]">
                    {qrisPayload ? 'Dynamic QRIS' : 'QRIS'}
                  </span>
                </div>

                {/* Scannable QR Container (Pure White for Maximum Scan Accuracy) */}
                <div className="bg-white p-4 rounded-2xl border border-[#E3DED5] shadow-[0_6px_20px_-10px_rgba(23,28,43,0.12)] max-w-[260px] w-full flex flex-col items-center">
                  {qrisPayload ? (
                    <QRCodeSVG
                      value={qrisPayload}
                      size={220}
                      level="M"
                      includeMargin={false}
                      className="w-full h-auto max-w-[220px] aspect-square"
                    />
                  ) : (
                    <div className="w-full flex flex-col items-center">
                      <img
                        src="/foto/qris.png"
                        alt="QRIS BuyBitsOfficial"
                        className="w-full h-auto object-contain rounded-lg"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/qris.png';
                        }}
                      />
                    </div>
                  )}
                  <span className="mt-2.5 text-[11px] text-[#747782]">
                    QRIS · Alipay+ Supported
                  </span>
                </div>

                {/* Exact Payable Amount */}
                <div className="w-full bg-white rounded-xl p-4 border border-[#E3DED5]">
                  <span className="text-[11px] text-[#747782] block">
                    {pick({
                      id: 'Nominal Tepat yang Harus Dibayar',
                      en: 'Exact Amount to Pay',
                      zh: '应付准确金额',
                      ms: 'Jumlah Tepat untuk Dibayar',
                    })}
                  </span>
                  <div className="text-2xl sm:text-3xl font-bold text-[#C94B50] font-mono tabular-nums mt-1">
                    {formatIdr(activeOrder?.finalTotalIdr || 0)}
                  </div>
                  {language !== 'id' && (
                    <div className="mt-1 text-xs text-[#747782] tabular-nums">
                      ≈ {formatPriceByLanguage(activeOrder?.finalTotalIdr || 0, language)}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Next Step: Check Payment & Upload Proof */}
            <button
              type="button"
              id="btn-check-payment"
              onClick={() => {
                setProofError(null);
                setStep('upload');
              }}
              className="w-full h-12 rounded-xl bg-[#171C2B] hover:bg-[#232A3E] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {pick({
                  id: 'Cek Pembayaran & Unggah Bukti',
                  en: 'Check Payment & Upload Proof',
                  zh: '核对付款并上传凭证',
                  ms: 'Semak Pembayaran & Muat Naik Bukti',
                })}
              </span>
            </button>
          </div>
        ) : (
          /* STEP 3: Payment Proof Upload & Final Confirmation */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setStep('payment')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#747782] hover:text-[#171C2B] cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  {activeOrder?.paymentMethodCode === 'USDT_BEP20'
                    ? pick({ id: 'Kembali ke USDT', en: 'Back to USDT', zh: '返回 USDT', ms: 'Kembali ke USDT' })
                    : pick({ id: 'Kembali ke QRIS', en: 'Back to QRIS', zh: '返回 QRIS', ms: 'Kembali ke QRIS' })}
                </span>
              </button>

              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C94B50] bg-[#C94B50]/10 px-3 py-1 rounded-lg tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTime}</span>
              </div>
            </div>

            {/* Order & Amount Bar */}
            <div className="bg-[#F6F4EF]/70 rounded-xl p-4 border border-[#E3DED5] flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-[11px] text-[#747782] block">
                  Order ID ({activeOrder?.paymentMethodCode === 'USDT_BEP20' ? 'USDT BEP20' : 'QRIS'})
                </span>
                <span className="font-mono font-semibold text-[#171C2B] text-sm">
                  #{activeOrder?.orderNumber}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-[#747782] block">
                  {pick({ id: 'Total Tagihan', en: 'Amount Due', zh: '应付金额', ms: 'Jumlah Bayaran' })}
                </span>
                <span className="font-mono font-bold text-[#C94B50] text-sm sm:text-base tabular-nums">
                  {activeOrder?.paymentMethodCode === 'USDT_BEP20' && activeOrder?.totalUsdt
                    ? formatUsdt(activeOrder.totalUsdt)
                    : formatIdr(activeOrder?.finalTotalIdr || 0)}
                </span>
              </div>
            </div>

            {/* Payment Proof Dropzone */}
            <div className="p-4 bg-[#F6F4EF]/50 border border-[#E3DED5] rounded-2xl space-y-3">
              <div className="flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-[#171C2B]" />
                <h4 className="font-display text-sm font-semibold text-[#171C2B]">
                  {pick({
                    id: 'Unggah Bukti Pembayaran',
                    en: 'Upload Payment Receipt',
                    zh: '上传付款凭证',
                    ms: 'Muat Naik Bukti Pembayaran',
                  })}
                </h4>
              </div>

              <input
                type="file"
                ref={proofFileInputRef}
                onChange={handleFileInputChange}
                accept={PROOF_FILE_INPUT_ACCEPT}
                className="hidden"
              />

              {proofImage ? (
                <div className="p-3 bg-white rounded-xl border border-[#4D896A]/40 flex items-center gap-3">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F6F4EF] border border-[#E3DED5] shrink-0">
                    <img src={proofImage} alt="Bukti Transfer" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-[#386B51] text-xs font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#4D896A]" />
                      <span>
                        {pick({
                          id: 'Bukti siap diverifikasi',
                          en: 'Receipt ready for verification',
                          zh: '凭证已就绪',
                          ms: 'Bukti sedia disahkan',
                        })}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#747782] truncate font-mono mt-0.5">
                      {proofFileName || 'bukti_transfer.png'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setProofImage('');
                        setProofFileName('');
                      }}
                      className="text-[11px] text-[#C94B50] font-medium mt-1 inline-flex items-center gap-1 cursor-pointer hover:underline"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>
                        {pick({
                          id: 'Hapus & ganti foto',
                          en: 'Remove & replace',
                          zh: '删除并重新上传',
                          ms: 'Padam & tukar foto',
                        })}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingProof(true);
                  }}
                  onDragLeave={() => setIsDraggingProof(false)}
                  onDrop={handleProofDrop}
                  onClick={() => proofFileInputRef.current?.click()}
                  className={`p-6 rounded-xl border border-dashed transition-colors text-center cursor-pointer flex flex-col items-center justify-center gap-2 ${
                    isDraggingProof
                      ? 'border-[#C94B50] bg-[#C94B50]/5'
                      : 'border-[#CFC8BA] bg-white hover:border-[#171C2B]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F6F4EF] border border-[#E3DED5] text-[#171C2B] flex items-center justify-center">
                    <FileImage className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-[#171C2B] block">
                      {pick({
                        id: 'Klik atau tarik foto bukti transfer ke sini',
                        en: 'Click or drag transfer receipt here',
                        zh: '点击或拖拽转账凭证图片至此处',
                        ms: 'Klik atau seret gambar resit ke sini',
                      })}
                    </span>
                    <span className="text-[11px] text-[#747782] block mt-1">
                      {pick({
                        id: 'Format foto maks. 5MB · Bisa juga ',
                        en: 'Max 5MB · Or press ',
                        zh: '最大 5MB · 或按 ',
                        ms: 'Maks. 5MB · Atau tekan ',
                      })}
                      <kbd className="px-1.5 py-0.5 bg-[#F6F4EF] border border-[#E3DED5] rounded text-[10px] font-mono text-[#171C2B]">
                        Ctrl+V
                      </kbd>
                    </span>
                  </div>
                </div>
              )}

              {proofError && (
                <div className="p-3 bg-[#C94B50]/10 border border-[#C94B50]/25 rounded-xl flex items-center gap-2 text-xs text-[#9E3539] font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#C94B50]" />
                  <span>{proofError}</span>
                </div>
              )}
            </div>

            <button
              type="button"
              id="btn-confirm-payment"
              onClick={handleConfirmPayment}
              disabled={isVerifyingPayment}
              className="w-full h-12 rounded-xl bg-[#C94B50] hover:bg-[#B13B40] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors duration-150 disabled:opacity-60"
            >
              {isVerifyingPayment ? (
                <>
                  <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>
                    {pick({
                      id: 'Mengirim Bukti Pembayaran...',
                      en: 'Submitting Payment Proof...',
                      zh: '正在提交付款凭证...',
                      ms: 'Menghantar Bukti Pembayaran...',
                    })}
                  </span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>
                    {pick({
                      id: 'Kirim Bukti & Selesaikan Pesanan',
                      en: 'Submit Receipt & Complete Order',
                      zh: '提交凭证并完成订单',
                      ms: 'Hantar Bukti & Selesaikan Pesanan',
                    })}
                  </span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Calm Customer Support Bar (Payment & Confirmation Steps) */}
        {step !== 'form' && (
          <div className="mt-4 pt-4 border-t border-[#E3DED5] flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-[#747782]">
              <Send className="w-4 h-4 text-[#171C2B] shrink-0" />
              <span>
                {pick({
                  id: 'Butuh bantuan? Hubungi support',
                  en: 'Need help? Contact support',
                  zh: '需要帮助？联系客服',
                  ms: 'Perlukan bantuan? Hubungi sokongan',
                })}{' '}
                <strong className="text-[#171C2B]">@buybitsofficial</strong>
              </span>
            </div>

            <a
              href="https://t.me/buybitsofficial"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-[#F6F4EF] hover:bg-[#E9E5DC] border border-[#E3DED5] text-[#171C2B] font-medium inline-flex items-center gap-1 shrink-0 transition-colors"
            >
              <span>Telegram</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    </ModalPortal>
  );
};

