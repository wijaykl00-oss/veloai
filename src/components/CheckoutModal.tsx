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
          id: '⚠️ Wajib mengunggah foto / screenshot bukti transfer sebelum menyelesaikan pesanan.',
          en: '⚠️ Please upload a transfer receipt photo / screenshot before completing the order.',
          zh: '⚠️ 完成订单前必须上传转账截图或付款回执。',
          ms: '⚠️ Wajib memuat naik foto / tangkap layar bukti pemindahan sebelum menyelesaikan pesanan.',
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

  return (
    <ModalPortal isOpen={isOpen} onClose={onClose}>
      <div className="modal-content bg-[#FFFDF8] rounded-2xl max-w-xl w-full p-4 sm:p-7 shadow-[6px_6px_0px_#171717] border-2 border-[#171717] relative font-space">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 bg-[#F5F0E6] border-2 border-[#171717] shadow-[2px_2px_0px_#171717] text-[#171717] hover:bg-[#D9252A] hover:text-white p-1.5 rounded-lg transition-colors duration-150 cursor-pointer z-10 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <X className="w-4 h-4 stroke-[2.5]" />
        </button>

        {step === 'form' ? (
          /* STEP 1: Customer Details & Order Breakdown */
          <div>
            <div className="mb-4">
              <span className="text-[10px] font-black text-[#DC2626] bg-white border-2 border-[#090D16] shadow-[2px_2px_0px_#090D16] px-2.5 py-0.5 rounded-md uppercase tracking-wider font-space">
                {pick({
                  id: 'Langkah 1 dari 2',
                  en: 'Step 1 of 2',
                  zh: '第 1 步 / 共 2 步',
                  ms: 'Langkah 1 daripada 2',
                })}
              </span>
              <h3 className="text-lg sm:text-xl font-black text-[#090D16] uppercase tracking-tight mt-2 font-display">
                {pick({
                  id: 'Data Pemesanan & Pengiriman',
                  en: 'Order & Delivery Information',
                  zh: '订单与发货信息',
                  ms: 'Maklumat Pesanan & Penghantaran',
                })}
              </h3>
              <p className="text-xs text-neutral-600 mt-0.5 font-medium">
                {pick({
                  id: 'Kredensial akun (Email, Password, API Key) akan otomatis diberikan dan dikirim ke Email ini.',
                  en: 'Account credentials (Email, Password, API Key) will be automatically provided and sent to this Email.',
                  zh: '账号凭据（邮箱、密码、API Key）将自动生成并发送至此邮箱。',
                  ms: 'Kredensial akaun (E-mel, Kata Laluan, Kunci API) akan diberikan secara automatik dan dihantar ke E-mel ini.',
                })}
              </p>
            </div>

            {/* List of Products being Checked Out */}
            <div className="mb-4 p-3 bg-white rounded-xl border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16]">
              <span className="text-[10px] font-black text-[#090D16] uppercase tracking-wider block mb-2 font-space">
                {pick({
                  id: `Produk yang Dipilih (${items.length} Item):`,
                  en: `Selected Products (${items.length} Items):`,
                  zh: `已选商品 (${items.length} 件):`,
                  ms: `Produk yang Dipilih (${items.length} Item):`,
                })}
              </span>
              <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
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
                      className="flex items-center justify-between bg-white p-2.5 rounded-lg border-2 border-[#090D16] text-xs font-space"
                    >
                      <div className="flex items-center gap-2">
                        <BrandLogo brand={item.product.brand} size="sm" />
                        <div>
                          <h5 className="font-black text-[#090D16] text-xs uppercase font-display">
                            {locProd.name}
                          </h5>
                          <span className="text-[10px] text-neutral-600 font-bold font-space">
                            Qty: {item.quantity} • {item.product.selectedTier?.label || locProd.durationBadge}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-[#DC2626] font-space block">
                          {formatPriceByLanguage(itemBaseIdr * item.quantity, language)}
                        </span>
                        {item.quantity > 1 && (
                          <span className="text-[10px] text-neutral-400 block font-space">
                            ({formatPriceByLanguage(itemBaseIdr, language)} / item)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {checkoutError && (
              <div className="mb-4 p-3 bg-rose-100 border-2 border-rose-600 rounded-xl flex items-center gap-2.5 text-xs text-rose-900 font-bold shadow-[2px_2px_0px_#e11d48]">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{checkoutError}</span>
              </div>
            )}

            <form onSubmit={handleProceedToPayment} className="space-y-3 sm:space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-black text-[#090D16] uppercase mb-1 font-space">
                    {t('checkout.full_name')}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={pick({
                      id: 'Nama Anda',
                      en: 'Your Name',
                      zh: '您的姓名',
                      ms: 'Nama Anda',
                    })}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-white border-2 border-[#090D16] rounded-xl text-[#090D16] font-bold placeholder-neutral-400 focus:outline-hidden shadow-[2px_2px_0px_#090D16]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black text-[#090D16] uppercase mb-1.5 font-space">
                    {pick({
                      id: 'Alamat Email (Penerima Akun / Kredensial) *',
                      en: 'Email Address (To Receive Credentials) *',
                      zh: '电子邮箱（用于接收账号凭据）*',
                      ms: 'Alamat E-mel (Penerima Akaun / Kredensial) *',
                    })}
                  </label>

                  {/* 2 Pilihan: Pakai Akun Saya / Buat Akun Baru */}
                  <div className="grid grid-cols-2 gap-2 mb-2.5 font-space">
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('use_mine');
                        setCheckoutError(null);
                      }}
                      className={`py-2 px-3 rounded-xl text-[11px] font-black uppercase tracking-wide border-2 border-[#090D16] transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        emailMode === 'use_mine'
                          ? 'bg-[#090D16] text-white shadow-[2px_2px_0px_#DC2626]'
                          : 'bg-white text-[#090D16] hover:bg-neutral-50 shadow-[2px_2px_0px_#090D16]'
                      }`}
                    >
                      {pick({
                        id: 'Pakai Akun Saya',
                        en: 'Use My Account',
                        zh: '使用我的邮箱',
                        ms: 'Guna Akaun Saya',
                      })}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode('create_new');
                        setCheckoutError(null);
                      }}
                      className={`py-2 px-3 rounded-xl text-[11px] font-black uppercase tracking-wide border-2 border-[#090D16] transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        emailMode === 'create_new'
                          ? 'bg-[#DC2626] text-white shadow-[2px_2px_0px_#090D16]'
                          : 'bg-white text-[#090D16] hover:bg-neutral-50 shadow-[2px_2px_0px_#090D16]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {pick({
                        id: 'Buat Akun Baru',
                        en: 'Create New Account',
                        zh: '创建新账号',
                        ms: 'Buat Akaun Baru',
                      })}
                    </button>
                  </div>

                  {emailMode === 'use_mine' ? (
                    <input
                      type="email"
                      required
                      placeholder="email@anda.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs bg-white border-2 border-[#090D16] rounded-xl text-[#090D16] font-bold placeholder-neutral-400 focus:outline-hidden shadow-[2px_2px_0px_#090D16]"
                    />
                  ) : (
                    <div className="p-3 bg-amber-50 border-2 border-[#090D16] rounded-xl shadow-[2px_2px_0px_#090D16] space-y-2.5 font-space">
                      <div className="flex items-center gap-1.5">
                        <Lock className="w-3 h-3 text-[#DC2626] flex-shrink-0" />
                        <span className="text-[10px] font-black uppercase text-[#090D16] tracking-wide">
                          {(() => {
                            const productNames = items
                              .map((item) => localizeProduct(item.product, language).name)
                              .join(', ');
                            return pick({
                              id: `Akun untuk ${productNames}`,
                              en: `Account for ${productNames}`,
                              zh: `${productNames} 专属账号`,
                              ms: `Akaun untuk ${productNames}`,
                            });
                          })()}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {/* Generated Email */}
                        <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border-2 border-[#090D16]">
                          <div className="min-w-0">
                            <span className="text-[9px] font-black uppercase text-neutral-500 block">
                              Email
                            </span>
                            <span className="text-xs font-black text-[#090D16] font-mono truncate block">
                              {generatedAccount.email}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyAccountField('email', generatedAccount.email)}
                            className="px-2 py-1 rounded bg-neutral-100 hover:bg-neutral-200 border border-[#090D16] text-[10px] font-black text-[#090D16] flex items-center gap-1 flex-shrink-0 cursor-pointer"
                          >
                            {copiedField === 'email' ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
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

                        {/* Generated Password */}
                        <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border-2 border-[#090D16]">
                          <div className="min-w-0">
                            <span className="text-[9px] font-black uppercase text-neutral-500 block">
                              Password
                            </span>
                            <span className="text-xs font-black text-[#DC2626] font-mono truncate block">
                              {generatedAccount.password}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyAccountField('password', generatedAccount.password)}
                            className="px-2 py-1 rounded bg-neutral-100 hover:bg-neutral-200 border border-[#090D16] text-[10px] font-black text-[#090D16] flex items-center gap-1 flex-shrink-0 cursor-pointer"
                          >
                            {copiedField === 'password' ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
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

                      <p className="text-[10px] font-bold text-amber-900">
                        {pick({
                          id: 'Simpan email & password di atas untuk login ke akun Anda.',
                          en: 'Save the email & password above to log into your account.',
                          zh: '请保存上方随机生成的邮箱与密码以便登录。',
                          ms: 'Simpan e-mel & kata laluan di atas untuk log masuk ke akaun anda.',
                        })}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-black text-[#090D16] uppercase mb-1 font-space">
                    {pick({
                      id: 'Nomor WhatsApp (Opsional untuk Notifikasi)',
                      en: 'WhatsApp Number (Optional for Alerts)',
                      zh: 'WhatsApp 号码（选填，用于即时通知）',
                      ms: 'Nombor WhatsApp (Pilihan untuk Notifikasi)',
                    })}
                  </label>
                  <input
                    type="tel"
                    placeholder="08123456789"
                    value={customerWhatsApp}
                    onChange={(e) => setCustomerWhatsApp(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-white border-2 border-[#090D16] rounded-xl text-[#090D16] font-bold placeholder-neutral-400 focus:outline-hidden shadow-[2px_2px_0px_#090D16]"
                  />
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2">
                <label className="block text-[11px] font-black text-[#090D16] uppercase font-space">
                  {pick({
                    id: 'Pilih Metode Pembayaran',
                    en: 'Select Payment Method',
                    zh: '选择付款方式',
                    ms: 'Pilih Kaedah Pembayaran',
                  })}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('QRIS')}
                    className={`py-3 px-4 rounded-xl border-2 flex items-center justify-center transition-all cursor-pointer ${
                      !isUsdtSelected
                        ? 'bg-red-50 border-[#DC2626] shadow-[3px_3px_0px_#DC2626]'
                        : 'bg-white border-[#090D16] hover:bg-neutral-50 shadow-[2px_2px_0px_#090D16]'
                    }`}
                  >
                    <span className="text-xs font-black text-[#090D16] uppercase font-space">
                      QRIS
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('USDT_BEP20')}
                    className={`py-3 px-4 rounded-xl border-2 flex items-center justify-center transition-all cursor-pointer ${
                      isUsdtSelected
                        ? 'bg-emerald-50 border-emerald-700 shadow-[3px_3px_0px_#047857]'
                        : 'bg-white border-[#090D16] hover:bg-neutral-50 shadow-[2px_2px_0px_#090D16]'
                    }`}
                  >
                    <span className="text-xs font-black text-[#090D16] uppercase font-space">
                      USDT (BEP20)
                    </span>
                  </button>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="bg-white rounded-xl p-4 border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] space-y-2 text-xs font-space">
                <div className="flex justify-between text-neutral-600 font-bold">
                  <span>
                    {pick({
                      id: `Subtotal (${items.length} item):`,
                      en: `Subtotal (${items.length} items):`,
                      zh: `商品小计 (${items.length} 件):`,
                      ms: `Subjumlah (${items.length} item):`,
                    })}
                  </span>
                  <span className="font-black text-[#090D16]">
                    {isUsdtSelected ? formatUsdt(previewTotalUsdt) : formatPriceByLanguage(baseTotalIdr, language)}
                  </span>
                </div>

                {isUsdtSelected ? (
                  <div className="flex justify-between items-center text-neutral-600 font-bold">
                    <span>
                      {pick({
                        id: 'Jaringan & Biaya Layanan:',
                        en: 'Network & Service Fee:',
                        zh: '网络与服务费:',
                        ms: 'Rangkaian & Caj:',
                      })}
                    </span>
                    <span className="font-black text-emerald-700 font-mono">
                      BEP20 • {pick({ id: 'Gratis (0 USDT)', en: 'Free (0 USDT)', zh: '免费 (0 USDT)', ms: 'Percuma (0 USDT)' })}
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-neutral-600 font-bold">
                    <span className="flex items-center gap-1.5">
                      <span>
                        {pick({
                          id: 'Biaya Layanan:',
                          en: 'Service Fee:',
                          zh: '服务费:',
                          ms: 'Caj Perkhidmatan:',
                        })}
                      </span>
                      <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-600 px-1.5 py-0.5 rounded font-mono font-bold">
                        +{uniqueCode}
                      </span>
                    </span>
                    <span className="font-black text-amber-900 font-mono">
                      +{formatPriceByLanguage(uniqueCode, language)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-neutral-600 font-bold">
                  <span>
                    {pick({
                      id: isUsdtSelected ? 'Kurs Konversi USDT:' : 'Kurs Hari Ini:',
                      en: isUsdtSelected ? 'USDT Conversion Rate:' : 'Exchange Rate Today:',
                      zh: isUsdtSelected ? 'USDT 折算汇率:' : '今日折算汇率:',
                      ms: isUsdtSelected ? 'Kadar Tukaran USDT:' : 'Kadar Tukaran Semasa:',
                    })}
                  </span>
                  <span className="font-black text-[#090D16]">
                    {isUsdtSelected
                      ? `1 USDT ≈ ${formatIdr(currentExchangeRate)}`
                      : language === 'zh'
                      ? `¥1 ≈ ${formatIdr(Math.round(currentExchangeRate / (rates?.USD_CNY || 6.67)))}`
                      : language === 'ms'
                      ? `RM 1 ≈ ${formatIdr(Math.round(currentExchangeRate / (rates?.USD_MYR || 4.12)))}`
                      : language === 'en'
                      ? `$1 ≈ ${formatIdr(currentExchangeRate)}`
                      : formatIdr(currentExchangeRate)}
                  </span>
                </div>

                {!isUsdtSelected && language !== 'id' && (
                  <div className="flex justify-between text-neutral-600 font-bold">
                    <span>
                      {pick({
                        id: 'Total dalam Rupiah (QRIS):',
                        en: 'Total in IDR (for QRIS):',
                        zh: '折合印尼盾 (QRIS扫码):',
                        ms: 'Jumlah dalam Rupiah (QRIS):',
                      })}
                    </span>
                    <span className="font-black text-[#090D16] font-mono">{formatIdr(previewFinalTotalIdr)}</span>
                  </div>
                )}

                <div className="flex justify-between items-baseline text-[#090D16] font-black pt-2 border-t-2 border-[#090D16]">
                  <div>
                    <span className="text-sm font-black block font-space">
                      {pick({
                        id: 'Total Pembayaran:',
                        en: 'Total Payment:',
                        zh: '应付总金额:',
                        ms: 'Jumlah Bayaran:',
                      })}
                    </span>
                    <span className="text-[10px] text-amber-800 font-bold block font-space">
                      {isUsdtSelected
                        ? pick({
                            id: '✓ Transfer via jaringan BEP20 (BNB Smart Chain)',
                            en: '✓ Transfer via BEP20 (BNB Smart Chain) network',
                            zh: '✓ 通过 BEP20 (BNB Smart Chain) 网络转账',
                            ms: '✓ Pindahan melalui rangkaian BEP20 (BNB Smart Chain)',
                          })
                        : pick({
                            id: `✓ Termasuk biaya layanan: +${uniqueCode}`,
                            en: `✓ Includes service fee: +${uniqueCode}`,
                            zh: `✓ 包含服务费：+${uniqueCode}`,
                            ms: `✓ Termasuk caj perkhidmatan: +${uniqueCode}`,
                          })}
                    </span>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-base sm:text-lg font-black font-space font-mono block ${
                        isUsdtSelected ? 'text-emerald-700' : 'text-[#DC2626]'
                      }`}
                    >
                      {isUsdtSelected
                        ? formatUsdt(previewTotalUsdt)
                        : formatPriceByLanguage(previewFinalTotalIdr, language)}
                    </span>
                    {(isUsdtSelected || language !== 'id') && (
                      <span className="text-[11px] text-neutral-500 font-bold font-mono block">
                        ≈ {formatIdr(previewFinalTotalIdr)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoadingCheckout}
                className={`w-full py-3.5 rounded-xl text-white text-xs font-black uppercase tracking-wider border-2 border-[#090D16] shadow-[4px_4px_0px_#090D16] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#090D16] active:translate-x-1 active:translate-y-1 active:shadow-[1px_1px_0px_#090D16] transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 font-space ${
                  isUsdtSelected
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-[#DC2626] hover:bg-[#b91c1c]'
                }`}
              >
                {isLoadingCheckout ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>
                      {isUsdtSelected
                        ? pick({
                            id: 'Menyiapkan Wallet USDT (BEP20)...',
                            en: 'Preparing USDT (BEP20) Wallet...',
                            zh: '正在准备 USDT (BEP20) 钱包...',
                            ms: 'Menyediakan Dompet USDT (BEP20)...',
                          })
                        : pick({
                            id: 'Membuat Dynamic QRIS...',
                            en: 'Generating Dynamic QRIS...',
                            zh: '正在生成动态 QRIS...',
                            ms: 'Menjana Dynamic QRIS...',
                          })}
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-yellow-300" />
                    <span>
                      {isUsdtSelected
                        ? pick({
                            id: 'Lanjut ke Bayar USDT (BEP20)',
                            en: 'Proceed to Pay USDT (BEP20)',
                            zh: '前往使用 USDT (BEP20) 付款',
                            ms: 'Teruskan ke Bayaran USDT (BEP20)',
                          })
                        : pick({
                            id: 'Lanjut ke Bayar Dynamic QRIS',
                            en: 'Proceed to Pay Dynamic QRIS',
                            zh: '前往扫描 QRIS 支付',
                            ms: 'Teruskan ke Bayaran Dynamic QRIS',
                          })}
                    </span>
                  </>
                )}
              </button>
            </form>
          </div>
        ) : step === 'payment' ? (
          /* STEP 2: QRIS / USDT Payment Screen + [Cek Pembayaran] Button */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pr-10 sm:pr-12">
              <button
                onClick={() => setStep('form')}
                className="flex items-center gap-1 text-xs font-black text-[#090D16] hover:text-[#DC2626] cursor-pointer font-space uppercase"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>
                  {pick({
                    id: 'Ubah Data',
                    en: 'Edit Info',
                    zh: '修改信息',
                    ms: 'Ubah Maklumat',
                  })}
                </span>
              </button>
              <div className="flex items-center gap-1.5 text-xs font-black text-[#DC2626] bg-white border-2 border-[#090D16] shadow-[2px_2px_0px_#090D16] px-2.5 sm:px-3 py-1 rounded-md font-mono whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 animate-spin" />
                <span>
                  {pick({
                    id: 'Sisa Waktu:',
                    en: 'Time Left:',
                    zh: '剩余时间:',
                    ms: 'Baki Masa:',
                  })}{' '}
                  {formatTime}
                </span>
              </div>
            </div>

            {timeLeft === 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setActiveOrder(null);
                    setQrisPayload('');
                    setUniqueCode(Math.floor(100 + Math.random() * 900));
                    setStep('form');
                  }}
                  className="px-2.5 py-1 rounded bg-[#DC2626] text-white text-[10px] font-black uppercase border border-[#090D16] cursor-pointer"
                >
                  {pick({
                    id: 'Waktu Habis • Buat Ulang',
                    en: 'Expired • Recreate',
                    zh: '已过期 • 重新生成',
                    ms: 'Tamat Masa • Buat Semula',
                  })}
                </button>
              </div>
            )}

            {/* Payment Card: USDT (BEP20) OR Official Indonesian Dynamic QRIS */}
            {activeOrder?.paymentMethodCode === 'USDT_BEP20' ? (
              <div className="bg-white rounded-2xl border-2 border-[#090D16] p-4 sm:p-5 shadow-[4px_4px_0px_#090D16] flex flex-col items-center text-center relative overflow-hidden">
                {/* Header BSC & USDT BEP20 */}
                <div className="w-full flex items-center justify-center gap-2 pb-3 border-b-2 border-neutral-200 mb-2 font-space">
                  <div className="bg-amber-400 text-[#090D16] text-[10px] sm:text-[11px] font-black px-2.5 py-0.5 rounded border border-[#090D16] shadow-[1px_1px_0px_#090D16]">
                    BNB SMART CHAIN
                  </div>
                  <div className="bg-emerald-600 text-white text-[10px] sm:text-[11px] font-black px-2.5 py-0.5 rounded border border-[#090D16] shadow-[1px_1px_0px_#090D16]">
                    USDT (BEP20)
                  </div>
                </div>

                <div className="mb-2">
                  <div className="text-[11px] font-black text-emerald-700 uppercase tracking-wider mb-0.5 font-mono">
                    Order ID: {activeOrder?.orderNumber}
                  </div>
                  <h4 className="text-sm sm:text-base font-black text-[#090D16] uppercase tracking-tight font-display">
                    BuyBits Crypto Wallet
                  </h4>
                </div>

                {/* Scannable BEP20 Wallet QR */}
                <div className="bg-white p-2.5 sm:p-3.5 rounded-xl border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] my-1.5 max-w-[240px] w-full flex flex-col items-center">
                  <div className="w-full flex items-center justify-between pb-1.5 mb-1.5 border-b border-neutral-200 text-[9px] font-black font-space">
                    <span className="text-amber-700">BEP20 / BSC</span>
                    <span className="text-emerald-700">USDT ONLY</span>
                  </div>
                  <div className="w-full flex flex-col items-center p-2 bg-white rounded-lg">
                    <img
                      src="/foto/usdt-bep20.png"
                      alt="QR Wallet USDT (BEP20) Buybits Official"
                      className="w-full h-auto max-w-[190px] aspect-square object-contain rounded-md"
                    />
                  </div>
                </div>

                {/* Strict Network Notice & Wallet Address Box */}
                <div className="w-full mt-2 space-y-2 text-left">
                  <div className="px-3 py-1.5 bg-amber-100 border-2 border-[#090D16] rounded-lg text-[10px] font-black text-amber-950 text-center">
                    {pick({
                      id: `⚠️ Wajib kirim lewat jaringan: ${USDT_BEP20_NETWORK}`,
                      en: `⚠️ Must send via network: ${USDT_BEP20_NETWORK}`,
                      zh: `⚠️ 请务必选择网络：${USDT_BEP20_NETWORK}`,
                      ms: `⚠️ Wajib hantar melalui rangkaian: ${USDT_BEP20_NETWORK}`,
                    })}
                  </div>

                  <div className="bg-[#F5F2EA] rounded-xl p-3 border-2 border-[#090D16]">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] font-black text-neutral-600 uppercase font-space">
                        {pick({
                          id: 'Alamat Wallet USDT (BEP20):',
                          en: 'USDT (BEP20) Wallet Address:',
                          zh: 'USDT (BEP20) 收款地址：',
                          ms: 'Alamat Dompet USDT (BEP20):',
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
                        className="px-2 py-1 rounded bg-white hover:bg-amber-200 border border-[#090D16] text-[10px] font-black text-[#090D16] flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === 'wallet' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>{pick({ id: 'Disalin', en: 'Copied', zh: '已复制', ms: 'Disalin' })}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>{pick({ id: 'Salin Wallet', en: 'Copy Wallet', zh: '复制地址', ms: 'Salin' })}</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="bg-white px-2.5 py-2 rounded-lg border border-[#090D16] font-mono text-[11px] font-black text-[#090D16] break-all select-all">
                      {activeOrder.cryptoWalletAddress || USDT_BEP20_WALLET_ADDRESS}
                    </div>
                  </div>
                </div>

                {/* Exact Amount To Pay (USDT) */}
                <div className="w-full bg-[#F5F2EA] rounded-xl p-3.5 border-2 border-[#090D16] mt-2 text-center">
                  <span className="text-[10px] font-black text-neutral-600 uppercase tracking-wider block font-space">
                    {pick({
                      id: 'Jumlah Tepat USDT yang Harus Dikirim:',
                      en: 'Exact USDT Amount to Send:',
                      zh: '应付准确 USDT 金额：',
                      ms: 'Jumlah Tepat USDT Perlu Dihantar:',
                    })}
                  </span>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <span className="text-2xl sm:text-3xl font-black text-emerald-700 font-space font-mono">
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
                      className="px-2 py-1 rounded bg-white hover:bg-amber-200 border border-[#090D16] text-[10px] font-black text-[#090D16] flex items-center gap-1 cursor-pointer"
                    >
                      {copiedField === 'usdt_amount' ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedField === 'usdt_amount' ? 'Disalin' : 'Salin'}</span>
                    </button>
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-neutral-600 font-mono">
                    ≈ {formatIdr(activeOrder.finalTotalIdr || 0)}
                  </div>
                </div>
              </div>
            ) : (
              /* Official Indonesian Dynamic QRIS Card using foto/qris.png */
              <div className="bg-white rounded-2xl border-2 border-[#090D16] p-4 sm:p-5 shadow-[4px_4px_0px_#090D16] flex flex-col items-center text-center relative overflow-hidden">
                {/* Header ALIPAY+ & QRIS */}
                <div className="w-full flex items-center justify-center gap-2 pb-3 border-b-2 border-neutral-200 mb-2 font-space">
                  <div className="bg-[#1677FF] text-white text-[10px] sm:text-[11px] font-black px-2.5 py-0.5 rounded border border-[#090D16] shadow-[1px_1px_0px_#090D16]">
                    ALIPAY+
                  </div>
                  <div className="bg-[#DC2626] text-white text-[10px] sm:text-[11px] font-black px-2.5 py-0.5 rounded border border-[#090D16] shadow-[1px_1px_0px_#090D16]">
                    QRIS
                  </div>
                </div>

                <div className="mb-2">
                  <div className="text-[11px] font-black text-[#DC2626] uppercase tracking-wider mb-0.5 font-mono">
                    Order ID: {activeOrder?.orderNumber}
                  </div>
                  <h4 className="text-sm sm:text-base font-black text-[#090D16] uppercase tracking-tight font-display">
                    Toko Kelontong
                  </h4>
                </div>

                {/* Scannable Dynamic QRIS Container */}
                <div className="bg-white p-2.5 sm:p-3.5 rounded-xl border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] my-1.5 max-w-[260px] sm:max-w-[280px] w-full flex flex-col items-center">
                  <div className="w-full flex items-center justify-between pb-1.5 mb-1.5 border-b border-neutral-200 text-[9px] font-black font-space">
                    <span className="text-[#1677FF]">ALIPAY+ SUPPORTED</span>
                    <span className="text-[#DC2626]">
                      {qrisPayload ? 'DYNAMIC QRIS' : 'GPN QRIS STATIS'}
                    </span>
                  </div>

                  {qrisPayload ? (
                    <div className="w-full flex flex-col items-center p-2 bg-white rounded-lg">
                      <QRCodeSVG
                        value={qrisPayload}
                        size={230}
                        level="M"
                        includeMargin={false}
                        className="w-full h-auto max-w-[220px] aspect-square rounded-md"
                      />
                    </div>
                  ) : (
                    <div className="w-full flex flex-col items-center">
                      <img
                        src="/foto/qris.png"
                        alt="QRIS Pembayaran Buybits Official"
                        className="w-full h-auto object-contain rounded-lg"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/qris.png';
                        }}
                      />
                      <div className="mt-1.5 text-[9px] font-bold text-neutral-500 font-space">
                        Mode QRIS Statis Cadangan
                      </div>
                    </div>
                  )}
                </div>

                {/* Exact Amount To Pay */}
                <div className="w-full bg-[#F5F2EA] rounded-xl p-3.5 border-2 border-[#090D16] mt-2 text-center">
                  <span className="text-[10px] font-black text-neutral-600 uppercase tracking-wider block font-space">
                    {pick({
                      id: 'Jumlah Nominal Tepat yang Harus Dibayar:',
                      en: 'Exact Amount to Pay:',
                      zh: '应付准确金额：',
                      ms: 'Jumlah Tepat yang Perlu Dibayar:',
                    })}
                  </span>
                  <div className="flex items-center justify-center gap-2 mt-1">
                    <span className="text-2xl sm:text-3xl font-black text-[#DC2626] font-space font-mono">
                      {formatIdr(activeOrder?.finalTotalIdr || 0)}
                    </span>
                  </div>
                  {language !== 'id' && (
                    <div className="mt-1 flex items-center justify-center gap-1.5">
                      <span className="text-xs font-black text-[#090D16] font-space font-mono">
                        ≈ {formatPriceByLanguage(activeOrder?.finalTotalIdr || 0, language)}
                      </span>
                      <span className="text-[10px] text-neutral-500 font-bold">
                        ({language === 'zh' ? '已折算人民币 ¥' : language === 'ms' ? 'Kadar Ringgit RM' : 'USD Equivalent $'})
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Action to Next Page: [Cek Pembayaran] -> Upload Proof Step */}
            <div className="space-y-2 pt-1 font-space">
              <button
                type="button"
                id="btn-check-payment"
                onClick={() => {
                  setProofError(null);
                  setStep('upload');
                }}
                className="w-full py-3.5 rounded-xl bg-[#DC2626] hover:bg-[#991B1B] text-white text-xs font-black uppercase tracking-wider border-2 border-[#090D16] shadow-[4px_4px_0px_#7F1D1D] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#090D16] active:translate-x-1 active:translate-y-1 active:shadow-[1px_1px_0px_#090D16] flex items-center justify-center gap-2 cursor-pointer transition-all duration-150"
              >
                <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                <span>
                  {pick({
                    id: 'Cek Pembayaran',
                    en: 'Check Payment & Upload Proof',
                    zh: '核对付款并上传凭证',
                    ms: 'Semak Pembayaran',
                  })}
                </span>
              </button>
            </div>
          </div>
        ) : (
          /* STEP 3: Dedicated Payment Proof Upload Page */
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pr-10 sm:pr-12">
              <button
                type="button"
                onClick={() => setStep('payment')}
                className="flex items-center gap-1 text-xs font-black text-[#090D16] hover:text-[#DC2626] cursor-pointer font-space uppercase"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>
                  {activeOrder?.paymentMethodCode === 'USDT_BEP20'
                    ? pick({
                        id: 'Kembali ke USDT (BEP20)',
                        en: 'Back to USDT (BEP20)',
                        zh: '返回 USDT (BEP20)',
                        ms: 'Kembali ke USDT (BEP20)',
                      })
                    : pick({
                        id: 'Kembali ke QRIS',
                        en: 'Back to QRIS',
                        zh: '返回 QRIS',
                        ms: 'Kembali ke QRIS',
                      })}
                </span>
              </button>
              <div className="flex items-center gap-1.5 text-xs font-black text-[#DC2626] bg-white border-2 border-[#090D16] shadow-[2px_2px_0px_#090D16] px-2.5 sm:px-3 py-1 rounded-md font-mono whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 animate-spin" />
                <span>
                  {pick({
                    id: 'Sisa Waktu:',
                    en: 'Time Left:',
                    zh: '剩余时间:',
                    ms: 'Baki Masa:',
                  })}{' '}
                  {formatTime}
                </span>
              </div>
            </div>

            {/* Order & Nominal Reminder Summary */}
            <div className="bg-white rounded-xl p-3.5 border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] flex items-center justify-between gap-3 text-xs font-space">
              <div>
                <span className="text-[10px] font-black text-neutral-500 uppercase block">
                  Order ID ({activeOrder?.paymentMethodCode === 'USDT_BEP20' ? 'USDT BEP20' : 'QRIS'})
                </span>
                <span className="font-mono font-black text-[#090D16]">
                  #{activeOrder?.orderNumber}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-black text-neutral-500 uppercase block">
                  {pick({
                    id: 'Total Tagihan',
                    en: 'Amount Due',
                    zh: '应付金额',
                    ms: 'Jumlah Bayaran',
                  })}
                </span>
                <span
                  className={`font-mono font-black text-sm sm:text-base ${
                    activeOrder?.paymentMethodCode === 'USDT_BEP20'
                      ? 'text-emerald-700'
                      : 'text-[#DC2626]'
                  }`}
                >
                  {activeOrder?.paymentMethodCode === 'USDT_BEP20' && activeOrder?.totalUsdt
                    ? formatUsdt(activeOrder.totalUsdt)
                    : formatIdr(activeOrder?.finalTotalIdr || 0)}
                </span>
              </div>
            </div>

            {/* MANDATORY PAYMENT PROOF UPLOAD SECTION */}
            <div className="p-4 bg-amber-50 border-2 border-[#090D16] shadow-[4px_4px_0px_#090D16] rounded-2xl space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-400 border-2 border-[#090D16] text-[#090D16] flex items-center justify-center shadow-[1px_1px_0px_#090D16]">
                  <UploadCloud className="w-4 h-4" />
                </div>
                <h4 className="text-xs font-black uppercase text-[#090D16] tracking-tight font-space">
                  {pick({
                    id: 'Upload Pembayaran',
                    en: 'Upload Payment Receipt',
                    zh: '上传付款凭证',
                    ms: 'Muat Naik Pembayaran',
                  })}
                </h4>
              </div>

              {/* Hidden file input */}
              <input
                type="file"
                ref={proofFileInputRef}
                onChange={handleFileInputChange}
                accept={PROOF_FILE_INPUT_ACCEPT}
                className="hidden"
              />

              {proofImage ? (
                /* Preview of Uploaded Proof */
                <div className="p-3 bg-white rounded-xl border-2 border-[#7F1D1D] shadow-[3px_3px_0px_#DC2626] flex items-center gap-3">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-neutral-100 border-2 border-[#090D16] flex-shrink-0 flex items-center justify-center">
                    <img src={proofImage} alt="Bukti Transfer" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 text-[#DC2626] text-xs font-black uppercase font-space">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {pick({
                          id: 'Bukti Siap Diverifikasi',
                          en: 'Receipt Ready for Verification',
                          zh: '凭证已就绪待核验',
                          ms: 'Bukti Sedia Disahkan',
                        })}
                      </span>
                    </div>
                    <p className="text-[10px] text-neutral-600 truncate font-mono mt-0.5">
                      {proofFileName || 'bukti_transfer.png'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setProofImage('');
                        setProofFileName('');
                      }}
                      className="text-[10px] text-[#DC2626] font-black uppercase tracking-wider mt-0.5 flex items-center gap-1 cursor-pointer font-space"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>
                        {pick({
                          id: 'Hapus & Ganti Foto',
                          en: 'Remove & Replace Photo',
                          zh: '删除并更换照片',
                          ms: 'Padam & Tukar Foto',
                        })}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Dropzone Area */
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingProof(true);
                  }}
                  onDragLeave={() => setIsDraggingProof(false)}
                  onDrop={handleProofDrop}
                  onClick={() => proofFileInputRef.current?.click()}
                  className={`p-4 rounded-xl border-2 border-dashed transition-all text-center cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                    isDraggingProof
                      ? 'border-[#DC2626] bg-red-100'
                      : 'border-[#090D16] bg-white hover:bg-neutral-50'
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg bg-amber-100 border-2 border-[#090D16] text-[#090D16] flex items-center justify-center shadow-[2px_2px_0px_#090D16]">
                    <FileImage className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-[#090D16] block uppercase font-space">
                      {pick({
                        id: 'Klik atau Tarik Foto Bukti Transfer ke Sini',
                        en: 'Click or Drag Transfer Receipt Here',
                        zh: '点击或拖拽转账凭证图片至此处',
                        ms: 'Klik atau Seret Gambar Resit Pemindahan ke Sini',
                      })}
                    </span>
                    <span className="text-[10px] text-neutral-600 block font-space">
                      {pick({
                        id: 'Semua foto bisa diupload (Maks. 5MB) atau ',
                        en: 'Any photo format allowed (Max 5MB) or press ',
                        zh: '支持上传任意照片（最大 5MB）或按 ',
                        ms: 'Semua foto boleh dimuat naik (Maks. 5MB) atau tekan ',
                      })}
                      <kbd className="px-1 py-0.5 bg-neutral-200 border border-[#090D16] rounded text-[9px] font-mono">Ctrl+V</kbd>
                      {pick({
                        id: ' paste',
                        en: ' to paste',
                        zh: ' 粘贴',
                        ms: ' untuk tampal',
                      })}
                    </span>
                  </div>
                  <span className="px-3 py-1 bg-[#090D16] text-white border-2 border-[#090D16] rounded-md text-[10px] font-black uppercase tracking-wider font-space shadow-[2px_2px_0px_#090D16]">
                    {pick({
                      id: 'Unggah Bukti Struk',
                      en: 'Upload Receipt Image',
                      zh: '上传付款回执',
                      ms: 'Muat Naik Resit',
                    })}
                  </span>
                </div>
              )}

              {proofError && (
                <div className="p-2.5 bg-rose-100 border-2 border-rose-600 rounded-lg flex items-center gap-2 text-xs text-rose-900 font-bold">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{proofError}</span>
                </div>
              )}
            </div>

            {/* Check & Submit Payment Button */}
            <div className="space-y-2 pt-1 font-space">
              <button
                type="button"
                id="btn-confirm-payment"
                onClick={handleConfirmPayment}
                disabled={isVerifyingPayment}
                className="w-full py-3.5 rounded-xl bg-[#DC2626] hover:bg-[#991B1B] text-white text-xs font-black uppercase tracking-wider border-2 border-[#090D16] shadow-[4px_4px_0px_#7F1D1D] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#090D16] active:translate-x-1 active:translate-y-1 active:shadow-[1px_1px_0px_#090D16] flex items-center justify-center gap-2 cursor-pointer transition-all duration-150 disabled:opacity-60"
              >
                {isVerifyingPayment ? (
                  <>
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>
                      {pick({
                        id: 'Memverifikasi Bukti Pembayaran...',
                        en: 'Verifying Payment Receipt...',
                        zh: '正在核验付款凭证...',
                        ms: 'Mengesahkan Bukti Pembayaran...',
                      })}
                    </span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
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
          </div>
        )}

        {/* Dedicated High-Contrast Telegram Support Card (shared on QRIS/USDT & Upload steps) */}
        {step !== 'form' && (
          <div className="mt-3 p-3 bg-sky-50 border-2 border-[#090D16] shadow-[3px_3px_0px_#090D16] rounded-xl flex items-center justify-between gap-3 text-left font-space">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#2AABEE] text-white border-2 border-[#090D16] flex items-center justify-center flex-shrink-0 shadow-[1px_1px_0px_#090D16]">
                <Send className="w-4 h-4 translate-x-[-0.5px]" />
              </div>
              <div>
                <span className="text-xs font-black text-[#090D16] block font-space">
                  {pick({
                    id: 'Bantuan & Konfirmasi',
                    en: 'Help & Confirmation',
                    zh: '帮助与确认',
                    ms: 'Bantuan & Pengesahan',
                  })}
                </span>
                <span className="text-[10px] text-neutral-600 font-bold block font-space">
                  Telegram: <b>@buybitsofficial</b>
                </span>
              </div>
            </div>

            <a
              href="https://t.me/buybitsofficial"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-1.5 rounded-lg bg-[#2AABEE] text-white text-xs font-black uppercase tracking-wider flex items-center gap-1 border-2 border-[#090D16] shadow-[2px_2px_0px_#090D16] hover:-translate-x-px hover:-translate-y-px hover:shadow-[3px_3px_0px_#090D16] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none flex-shrink-0 cursor-pointer font-space"
            >
              <span>
                {pick({
                  id: 'Chat',
                  en: 'Chat',
                  zh: '咨询客服',
                  ms: 'Sembang',
                })}
              </span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}
      </div>
    </ModalPortal>
  );
};

