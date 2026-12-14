import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import {
  Copy,
  Check,
  Clock,
  ArrowLeft,
  ArrowRight,
  Lock,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Send,
  ExternalLink,
  Download,
  UploadCloud,
  Upload,
  Trash2,
  CheckCircle2,
  Home,
  Mail,
  Phone,
  Star,
} from 'lucide-react';
import {
  CartItem,
  Order,
  User,
  PaymentMethodCode,
  USDT_BEP20_WALLET_ADDRESS,
  USDT_BEP20_NETWORK,
} from '../types';
import {
  convertUsdToIdr,
  formatIdr,
  formatPriceByLanguage,
  ALL_PRODUCTS,
  FLASH_SALE_PRODUCTS,
} from '../data/products';
import { convertIdrToUsdt, formatUsdt } from '../services/currencyService';
import {
  createCheckoutOrder,
  syncOrderToServer,
  submitPaymentProof,
  validateProofImageFileClient,
  PROOF_FILE_INPUT_ACCEPT,
  computeCartSignature,
  getPendingCheckoutDraft,
  savePendingCheckoutDraft,
  getRemainingSecondsFromIso,
} from '../services/orderService';
import { BrandLogo } from './BrandLogo';
import { PageTransition } from './ui/PageTransition';
import { Reveal } from './ui/Reveal';
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { localizeProduct } from '../i18n/productTranslations';
import {
  calculateResellerPriceIdr,
  isApprovedResellerAccount,
  resolveResellerDisplayPricing,
} from '../utils/resellerPricing';

interface CheckoutPageProps {
  items: CartItem[];
  currentUser: User | null;
  onBackToCatalog: () => void;
  onOrderCompleted: (order: Order) => void;
}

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

function formatInvoiceCode(order: Order): string {
  const dateObj = order.createdAtIso ? new Date(order.createdAtIso) : new Date();
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `INV/${y}${m}${d}/${order.orderNumber}`;
}

function formatPaymentDateTime(order: Order): string {
  const dateObj = order.paymentProof?.uploadedAt
    ? new Date(order.paymentProof.uploadedAt)
    : order.createdAtIso
      ? new Date(order.createdAtIso)
      : new Date();
  try {
    const formatted = dateObj.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${formatted.replace('.', ':')} WIB`;
  } catch {
    return order.createdAt;
  }
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  currentUser,
  onBackToCatalog,
  onOrderCompleted,
}) => {
  const { language, t } = useLanguage();
  const pick = <T,>(map: Record<Language, T>): T => map[language] ?? map.id;

  const [step, setStep] = useState<'form' | 'payment' | 'success'>('form');
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [emailMode, setEmailMode] = useState<'use_mine' | 'create_new'>('use_mine');
  const [generatedAccount] = useState<{ email: string; password: string }>(() =>
    getOrCreateGeneratedAccount()
  );
  const [copiedField, setCopiedField] = useState<
    'email' | 'password' | 'wallet' | 'usdt_amount' | 'idr_amount' | null
  >(null);
  const [customerWhatsApp, setCustomerWhatsApp] = useState(currentUser?.phone || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodCode>('QRIS');

  const [isLoadingCheckout, setIsLoadingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // 3-digit unique code for automated verification
  const [uniqueCode, setUniqueCode] = useState<number>(() => Math.floor(100 + Math.random() * 900));
  const [previewOrderNumber] = useState<string>(() => `AIS-${Date.now().toString().slice(-6)}`);

  // Active & Completed Order Details
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [qrisPayload, setQrisPayload] = useState<string>('');
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [timeLeft, setTimeLeft] = useState(900); // 15 minutes in seconds

  // Payment Proof Upload States
  const [proofImage, setProofImage] = useState<string>('');
  const [proofFileName, setProofFileName] = useState<string>('');
  const [proofError, setProofError] = useState<string | null>(null);
  const [isDraggingProof, setIsDraggingProof] = useState(false);

  const proofFileInputRef = useRef<HTMLInputElement | null>(null);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);
  const hasHydratedRef = useRef(false);

  const cartSignature = computeCartSignature(items);

  // Restore saved checkout draft / unpaid order when mounted
  useEffect(() => {
    if (step === 'success' && completedOrder) return;

    const draft = getPendingCheckoutDraft();
    setCheckoutError(null);
    setIsVerifyingPayment(false);
    setProofError(null);
    setCopiedField(null);

    if (draft) {
      if (draft.customerName) setCustomerName(draft.customerName);
      if (draft.customerEmail) setCustomerEmail(draft.customerEmail);
      if (draft.emailMode) setEmailMode(draft.emailMode);
      if (draft.customerWhatsApp) setCustomerWhatsApp(draft.customerWhatsApp);
      if (draft.paymentMethod) setPaymentMethod(draft.paymentMethod);

      if (draft.cartSignature === cartSignature) {
        if (draft.uniqueCode >= 100 && draft.uniqueCode <= 999) {
          setUniqueCode(draft.uniqueCode);
        }
        if ((draft.step === 'payment' || draft.step === 'upload') && draft.activeOrder) {
          setActiveOrder(draft.activeOrder);
          setQrisPayload(draft.qrisPayload || draft.activeOrder.qrisPayload || '');
          setTimeLeft(getRemainingSecondsFromIso(draft.activeOrder.expiresAt, 900));
          setStep('payment');
        } else {
          setActiveOrder(draft.activeOrder || null);
          setQrisPayload(draft.qrisPayload || '');
          setStep('form');
          setTimeLeft(900);
        }
      } else if (items.length > 0) {
        setStep('form');
        setActiveOrder(null);
        setQrisPayload('');
        setTimeLeft(900);
        setUniqueCode(Math.floor(100 + Math.random() * 900));
      }
    } else if (items.length > 0) {
      setStep('form');
      setActiveOrder(null);
      setQrisPayload('');
      setTimeLeft(900);
      setUniqueCode(Math.floor(100 + Math.random() * 900));
      setEmailMode('use_mine');
      setPaymentMethod('QRIS');
    }

    hasHydratedRef.current = true;
  }, [cartSignature]);

  // Persist form inputs & unpaid order continuously so browser reloads never lose progress
  useEffect(() => {
    if (!hasHydratedRef.current || items.length === 0 || step === 'success') return;

    savePendingCheckoutDraft({
      cartSignature,
      step: step === 'payment' ? 'payment' : 'form',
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
    }
  }, [currentUser]);

  // Support paste from clipboard in Step 2 (Payment + Upload)
  useEffect(() => {
    if (step !== 'payment') return;

    const handlePaste = (e: ClipboardEvent) => {
      const clipboardItems = e.clipboardData?.items;
      if (!clipboardItems) return;

      for (let i = 0; i < clipboardItems.length; i++) {
        if (clipboardItems[i].type.indexOf('image') !== -1) {
          const blob = clipboardItems[i].getAsFile();
          if (blob) {
            handleProcessProofFile(blob);
          }
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [step]);

  // Payment Countdown Timer derived from real expiresAt timestamp
  useEffect(() => {
    if (step !== 'payment' || !activeOrder) return;
    const syncRemaining = () => {
      setTimeLeft(getRemainingSecondsFromIso(activeOrder.expiresAt, 900));
    };
    syncRemaining();
    const timer = setInterval(syncRemaining, 1000);
    return () => clearInterval(timer);
  }, [step, activeOrder]);

  // Trigger celebratory confetti when arriving on Step 3 (Success)
  useEffect(() => {
    if (step === 'success' && completedOrder) {
      try {
        confetti({
          particleCount: 75,
          spread: 70,
          origin: { y: 0.55 },
        });
      } catch {
        // Safe fallback
      }
    }
  }, [step, completedOrder]);

  if (step !== 'success' && items.length === 0 && !activeOrder) {
    return (
      <div className="min-h-screen checkout-neobrutal-bg flex items-center justify-center p-6 font-space">
        <div className="neo-card rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <h2 className="text-xl font-black uppercase text-black font-display">
            Keranjang Belanja Kosong
          </h2>
          <p className="text-sm text-neutral-600 font-medium">
            Silakan pilih produk terlebih dahulu dari katalog untuk melanjutkan checkout.
          </p>
          <button
            type="button"
            onClick={onBackToCatalog}
            className="neo-btn w-full py-3 rounded-xl bg-[#DC2626] text-white text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            Kembali ke Katalog
          </button>
        </div>
      </div>
    );
  }

  const isApprovedReseller = isApprovedResellerAccount(currentUser);
  let normalSubtotalIdr = 0;
  let resellerDiscountTotalIdr = 0;
  const baseTotalIdr = items.reduce((sum, item) => {
    const catalogProduct =
      FLASH_SALE_PRODUCTS.find((p) => p.id === item.product.id) ||
      ALL_PRODUCTS.find((p) => p.id === item.product.id) ||
      item.product;
    const normalUnitIdr =
      item.product.selectedTier?.price ??
      catalogProduct.priceIdr ??
      item.product.priceIdr ??
      convertUsdToIdr(item.finalPriceUsd);
    const pricing = calculateResellerPriceIdr(normalUnitIdr, isApprovedReseller);
    normalSubtotalIdr += normalUnitIdr * item.quantity;
    resellerDiscountTotalIdr += pricing.discountAmountIdr * item.quantity;
    return sum + pricing.finalPriceIdr * item.quantity;
  }, 0);
  const isUsdtSelected = paymentMethod === 'USDT_BEP20';
  const baseThousands = Math.floor(baseTotalIdr / 1000) * 1000;
  const previewFinalTotalIdr = isUsdtSelected
    ? Math.round(baseTotalIdr)
    : baseThousands + uniqueCode;
  const previewTotalUsdt = convertIdrToUsdt(baseTotalIdr);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formatTime = `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}`;

  const handleCopyField = (
    field: 'email' | 'password' | 'wallet' | 'usdt_amount' | 'idr_amount',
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
      const result = createCheckoutOrder({
        customerName: customerName.trim() || 'Pelanggan Buybits',
        customerEmail: effectiveEmail,
        customerWhatsApp: customerWhatsApp.trim(),
        items,
        uniqueCode,
        paymentMethodCode: paymentMethod,
        isApprovedReseller,
        skipBackgroundSync: true,
      });

      const syncedOrder = await syncOrderToServer(result.order);

      setActiveOrder(syncedOrder);
      setQrisPayload(syncedOrder.qrisPayload || result.qrisPayload);
      setTimeLeft(getRemainingSecondsFromIso(syncedOrder.expiresAt, 900));
      setProofError(null);
      setStep('payment');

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

  const handleDownloadQrImage = () => {
    if (!activeOrder) return;
    const isOrderUsdt = activeOrder.paymentMethodCode === 'USDT_BEP20';

    if (isOrderUsdt) {
      const link = document.createElement('a');
      link.href = '/foto/usdt-bep20.png';
      link.download = `USDT-BEP20-${activeOrder.orderNumber}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const svgEl = qrContainerRef.current?.querySelector('svg');
    if (svgEl) {
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svgEl);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const width = 640;
        const height = 820;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);

          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 6;
          ctx.strokeRect(18, 18, width - 36, height - 36);

          ctx.fillStyle = '#000000';
          ctx.font = '900 32px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('TOKO KELONTONG', width / 2, 86);

          ctx.fillStyle = '#DC2626';
          ctx.font = '700 20px monospace';
          ctx.fillText(`ORDER ID: #${activeOrder.orderNumber}`, width / 2, 124);

          const qrSize = 440;
          const qrX = (width - qrSize) / 2;
          const qrY = 156;
          ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

          ctx.fillStyle = '#F5F2EA';
          ctx.fillRect(60, 626, width - 120, 124);
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 3;
          ctx.strokeRect(60, 626, width - 120, 124);

          ctx.fillStyle = '#525252';
          ctx.font = '700 16px sans-serif';
          ctx.fillText('NOMINAL TEPAT YANG HARUS DIBAYAR', width / 2, 666);

          ctx.fillStyle = '#DC2626';
          ctx.font = '900 40px monospace';
          ctx.fillText(formatIdr(activeOrder.finalTotalIdr), width / 2, 720);

          const pngUrl = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = pngUrl;
          link.download = `QRIS-TOKO-KELONTONG-${activeOrder.orderNumber}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
        URL.revokeObjectURL(url);
      };
      img.src = url;
      return;
    }

    const fallbackLink = document.createElement('a');
    fallbackLink.href = '/foto/qris.png';
    fallbackLink.download = `QRIS-${activeOrder.orderNumber}.png`;
    document.body.appendChild(fallbackLink);
    fallbackLink.click();
    document.body.removeChild(fallbackLink);
  };

  const handleDownloadInvoiceReceipt = () => {
    if (!completedOrder) return;

    const canvas = document.createElement('canvas');
    const width = 900;
    const height = 1040;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background cream
    ctx.fillStyle = '#F5F3EE';
    ctx.fillRect(0, 0, width, height);

    // Shadow
    ctx.fillStyle = '#000000';
    ctx.fillRect(58, 58, width - 104, height - 104);

    // Main white card
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(46, 46, width - 104, height - 104);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(46, 46, width - 104, height - 104);

    // Header
    ctx.fillStyle = '#000000';
    ctx.font = '900 30px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TOKO KELONTONG', 90, 118);

    ctx.fillStyle = '#DC2626';
    ctx.font = '900 22px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`#${completedOrder.orderNumber}`, width - 102, 118);

    // Divider
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(90, 146);
    ctx.lineTo(width - 102, 146);
    ctx.stroke();

    // Status Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.font = '900 38px sans-serif';
    ctx.fillText('STRUK / INVOICE TRANSAKSI', width / 2, 212);

    ctx.fillStyle = '#525252';
    ctx.font = '700 18px sans-serif';
    ctx.fillText('Terima kasih! Pesanan Anda telah diproses oleh Toko Kelontong.', width / 2, 248);

    // Details list
    const isOrderUsdt = completedOrder.paymentMethodCode === 'USDT_BEP20';
    const rows: [string, string][] = [
      ['No. Invoice', formatInvoiceCode(completedOrder)],
      ['Nama Pembeli', completedOrder.customerName || '-'],
      ['Email Penerima', completedOrder.customerEmail || '-'],
      ['WhatsApp', completedOrder.customerWhatsApp || '-'],
      ['Metode Pembayaran', isOrderUsdt ? 'USDT (BEP20)' : 'QRIS (Dynamic)'],
      ['Waktu Pembayaran', formatPaymentDateTime(completedOrder)],
      [
        'Biaya Layanan',
        isOrderUsdt ? 'Gratis (0 USDT)' : formatIdr(completedOrder.uniqueCode || 0),
      ],
    ];

    let y = 315;
    for (const [label, value] of rows) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#525252';
      ctx.font = '700 19px sans-serif';
      ctx.fillText(label, 90, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#000000';
      ctx.font = '800 19px monospace';
      ctx.fillText(value, width - 102, y);
      y += 46;
    }

    // Products section
    y += 12;
    ctx.strokeStyle = '#E5E7EB';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(90, y);
    ctx.lineTo(width - 102, y);
    ctx.stroke();

    y += 38;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#000000';
    ctx.font = '900 20px sans-serif';
    ctx.fillText('PRODUK YANG DIBELI:', 90, y);
    y += 36;

    for (const item of completedOrder.items) {
      const duration = item.product.selectedTier?.label || item.product.durationBadge || '';
      const lineTitle = `${item.product.name} (${item.quantity}x${duration ? ` • ${duration}` : ''})`;
      const itemPrice = formatIdr((item.finalPriceIdr || item.product.priceIdr || 0) * item.quantity);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#171717';
      ctx.font = '800 18px sans-serif';
      ctx.fillText(lineTitle.slice(0, 48), 90, y);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#000000';
      ctx.font = '800 18px monospace';
      ctx.fillText(itemPrice, width - 102, y);
      y += 36;
    }

    // Total Box
    const totalBoxY = Math.max(y + 16, 780);
    ctx.fillStyle = '#F5F2EA';
    ctx.fillRect(90, totalBoxY, width - 192, 92);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.strokeRect(90, totalBoxY, width - 192, 92);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#000000';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('TOTAL PEMBAYARAN', 118, totalBoxY + 56);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 32px monospace';
    ctx.fillText(
      isOrderUsdt && completedOrder.totalUsdt
        ? formatUsdt(completedOrder.totalUsdt)
        : formatIdr(completedOrder.finalTotalIdr),
      width - 128,
      totalBoxY + 58
    );

    // Tilted LUNAS / PAID stamp
    ctx.save();
    ctx.translate(width - 235, 595);
    ctx.rotate(-0.2);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(-120, -32, 240, 64);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 5;
    ctx.strokeRect(-120, -32, 240, 64);
    ctx.fillStyle = '#DC2626';
    ctx.font = '900 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LUNAS / PAID', 0, 10);
    ctx.restore();

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#737373';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('Bantuan Customer Support: Telegram @buybitsofficial', width / 2, height - 92);

    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `INVOICE-${completedOrder.orderNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
      setCompletedOrder(updatedOrder);
      setStep('success');
      onOrderCompleted(updatedOrder);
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

  const headerOrderNumber =
    step === 'success'
      ? completedOrder?.orderNumber || activeOrder?.orderNumber || previewOrderNumber
      : activeOrder?.orderNumber || previewOrderNumber;

  const currentStepNumber = step === 'form' ? 1 : step === 'payment' ? 2 : 3;

  // Highlight trailing 3 unique digits in Electric Lime (#C8FF00) for instant visual recognition
  const renderHighlightedIdr = (amountIdr: number) => {
    const formatted = formatIdr(amountIdr);
    if (formatted.length <= 3) {
      return <span className="text-[#C8FF00]">{formatted}</span>;
    }
    const prefix = formatted.slice(0, -3);
    const trailing = formatted.slice(-3);
    return (
      <>
        <span className="text-[#FAFAFA]">{prefix}</span>
        <span className="text-[#C8FF00] bg-[#C8FF00]/15 px-1 rounded-[2px] border-b-2 border-[#C8FF00]">
          {trailing}
        </span>
      </>
    );
  };

  return (
    <div className="min-h-screen checkout-neobrutal-bg text-[#FAFAFA] font-space flex flex-col">
      {/* ==========================================================
          DARK NEO-BRUTALIST STICKY CHECKOUT HEADER (ALL 3 STEPS)
         ========================================================== */}
      <Reveal immediate delayMs={0} durationMs={950} as="header" className="sticky top-0 z-40 bg-[#0B0D12]/95 backdrop-blur-md border-b-[3px] border-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* LEFT: Back button + VeloAI Logo */}
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              {step === 'payment' ? (
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="neo-btn-sm bg-[#141822] hover:bg-[#C8FF00] text-[#FAFAFA] hover:text-[#0B0D12] inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide cursor-pointer px-3 py-1.5"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[2.75]" />
                  <span>
                    {pick({ id: 'UBAH DATA', en: 'EDIT INFO', zh: '修改信息', ms: 'UBAH DATA' })}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBackToCatalog}
                  className="neo-btn-sm bg-[#141822] hover:bg-[#C8FF00] text-[#FAFAFA] hover:text-[#0B0D12] inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide cursor-pointer px-3 py-1.5"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[2.75]" />
                  <span>
                    {pick({ id: 'KEMBALI', en: 'BACK', zh: '返回目录', ms: 'KEMBALI' })}
                  </span>
                </button>
              )}

              <span className="h-5 w-[2px] bg-[#FAFAFA]/25 hidden sm:inline-block" />

              <div className="hidden sm:flex items-center gap-2 min-w-0">
                <img
                  src="/veloai-logo.png"
                  alt="VeloAI"
                  className="w-7 h-7 rounded-[2px] border-[2px] border-[#C8FF00] object-cover shrink-0"
                />
                <span className="text-sm sm:text-base font-black uppercase tracking-tight text-[#FAFAFA] font-display truncate">
                  VELO<span className="text-[#C8FF00]">AI</span> CHECKOUT
                </span>
              </div>
            </div>

            {/* CENTER: 3-Step Progress Stepper (Desktop inline) */}
            <nav
              aria-label="Checkout Steps"
              className="hidden lg:flex items-center gap-2 text-[11px] font-black uppercase tracking-wider"
            >
              {[
                { num: 1, label: '1. DETAIL' },
                { num: 2, label: '2. DYNAMIC QRIS' },
                { num: 3, label: '3. SELESAI' },
              ].map((s, idx) => (
                <React.Fragment key={s.num}>
                  <div
                    className={`px-3.5 py-1.5 rounded-[2px] border-[2px] flex items-center gap-1.5 ${
                      currentStepNumber === s.num
                        ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12] shadow-[3px_3px_0px_#000000]'
                        : currentStepNumber > s.num
                          ? 'bg-[#141822] text-[#00E5FF] border-[#00E5FF]'
                          : 'bg-[#141822] text-[#9CA3AF] border-[#FAFAFA]/25'
                    }`}
                  >
                    {currentStepNumber > s.num && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    <span>{s.label}</span>
                  </div>
                  {idx < 2 && <ArrowRight className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />}
                </React.Fragment>
              ))}
            </nav>

            {/* RIGHT: Order ID or Countdown Timer */}
            <div>
              {step === 'payment' ? (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[2px] bg-[#141822] border-[2.5px] border-[#C8FF00] text-[#C8FF00] shadow-[3px_3px_0px_#C8FF00] text-xs font-black font-mono whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 stroke-[2.75]" />
                  <span>
                    {pick({ id: 'SISA WAKTU:', en: 'TIME LEFT:', zh: '剩余时间:', ms: 'BAKI MASA:' })}{' '}
                    {formatTime}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[2px] bg-[#141822] border-[2px] border-[#FAFAFA] text-[#FAFAFA] shadow-[3px_3px_0px_#000000] text-xs font-black font-mono whitespace-nowrap">
                  <span>ID: {headerOrderNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Stepper */}
          <nav
            aria-label="Checkout Steps Mobile"
            className="flex lg:hidden items-center justify-center gap-1.5 mt-3 pt-2.5 border-t border-[#FAFAFA]/15 text-[10px] font-black uppercase tracking-wide flex-wrap"
          >
            {[
              { num: 1, label: '1. DETAIL' },
              { num: 2, label: '2. QRIS' },
              { num: 3, label: '3. SELESAI' },
            ].map((s, idx) => (
              <React.Fragment key={s.num}>
                <div
                  className={`px-2.5 py-1 rounded-[2px] border-[2px] flex items-center gap-1 ${
                    currentStepNumber === s.num
                      ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12]'
                      : currentStepNumber > s.num
                        ? 'bg-[#141822] text-[#00E5FF] border-[#00E5FF]'
                        : 'bg-[#141822] text-[#9CA3AF] border-[#FAFAFA]/20'
                  }`}
                >
                  {currentStepNumber > s.num && <Check className="w-3 h-3 stroke-[3]" />}
                  <span>{s.label}</span>
                </div>
                {idx < 2 && <ArrowRight className="w-3 h-3 text-[#9CA3AF] shrink-0" />}
              </React.Fragment>
            ))}
          </nav>
        </div>
      </Reveal>

      {/* ==========================================================
          MAIN STEP CONTENT AREA
         ========================================================== */}
      <main className="flex-1 w-full">
        <PageTransition transitionKey={step}>
        {/* ========================================================
            HALAMAN 1: DETAIL PESANAN & METODE PEMBAYARAN
           ======================================================== */}
        {step === 'form' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <form
              onSubmit={handleProceedToPayment}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
            >
              {/* LEFT COLUMN: DATA PENERIMA + METODE PEMBAYARAN */}
              <div className="lg:col-span-7 space-y-6">
                <Reveal immediate delayMs={100} durationMs={1000}>
                  <section className="neo-card p-5 sm:p-7">
                    <div className="mb-5">
                      <span className="inline-block text-[10px] font-black text-[#0B0D12] bg-[#C8FF00] border-[2px] border-[#0B0D12] shadow-[2px_2px_0px_#000000] px-3 py-0.5 rounded-[2px] uppercase tracking-wider">
                        {pick({ id: 'LANGKAH 1 DARI 2', en: 'STEP 1 OF 2', zh: '第 1 步 / 共 2 步', ms: 'LANGKAH 1 DARIPADA 2' })}
                      </span>
                      <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight text-[#FAFAFA] font-display mt-3">
                        {pick({ id: 'DATA PENERIMA', en: 'RECIPIENT DETAILS', zh: '收件人信息', ms: 'MAKLUMAT PENERIMA' })}
                      </h1>
                    </div>

                    {checkoutError && (
                      <div className="mb-4 p-3.5 bg-rose-950/80 border-[2.5px] border-rose-500 rounded-[2px] flex items-center gap-2.5 text-xs text-rose-200 font-bold">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                        <span>{checkoutError}</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-black text-[#9CA3AF] uppercase mb-1.5 tracking-wider">
                          {t('checkout.full_name')}
                        </label>
                        <input
                          type="text"
                          required
                          placeholder={pick({ id: 'Nama Lengkap Anda', en: 'Your Full Name', zh: '您的姓名', ms: 'Nama Penuh Anda' })}
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="neo-input w-full px-4 py-3 text-sm font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-black text-[#9CA3AF] uppercase mb-2 tracking-wider">
                          {pick({
                            id: 'ALAMAT EMAIL (PENERIMA AKUN / KREDENSIAL) *',
                            en: 'EMAIL ADDRESS (TO RECEIVE CREDENTIALS) *',
                            zh: '电子邮箱（用于接收账号凭据）*',
                            ms: 'ALAMAT E-MEL (PENERIMA AKAUN / KREDENSIAL) *',
                          })}
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                          <button
                            type="button"
                            onClick={() => {
                              setEmailMode('use_mine');
                              setCheckoutError(null);
                            }}
                            className={`py-2.5 px-4 rounded-[2px] text-xs font-black uppercase tracking-wide cursor-pointer flex items-center justify-center gap-1.5 border-[2.5px] ${
                              emailMode === 'use_mine'
                                ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12] shadow-[3px_3px_0px_#000000]'
                                : 'bg-[#0B0D12] text-[#FAFAFA] border-[#FAFAFA]/40 hover:border-[#C8FF00]'
                            }`}
                          >
                            {pick({ id: 'PAKAI AKUN SAYA', en: 'USE MY ACCOUNT', zh: '使用我的邮箱', ms: 'GUNA AKAUN SAYA' })}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEmailMode('create_new');
                              setCheckoutError(null);
                            }}
                            className={`py-2.5 px-4 rounded-[2px] text-xs font-black uppercase tracking-wide cursor-pointer flex items-center justify-center gap-1.5 border-[2.5px] ${
                              emailMode === 'create_new'
                                ? 'bg-[#00E5FF] text-[#0B0D12] border-[#0B0D12] shadow-[3px_3px_0px_#000000]'
                                : 'bg-[#0B0D12] text-[#FAFAFA] border-[#FAFAFA]/40 hover:border-[#00E5FF]'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {pick({ id: 'BUAT AKUN BARU', en: 'CREATE NEW ACCOUNT', zh: '创建新账号', ms: 'BUAT AKAUN BARU' })}
                            </span>
                          </button>
                        </div>

                        {emailMode === 'use_mine' ? (
                          <input
                            type="email"
                            required
                            placeholder="email@anda.com"
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            className="neo-input w-full px-4 py-3 text-sm font-bold"
                          />
                        ) : (
                          <div className="p-4 bg-[#0B0D12] border-[2.5px] border-[#00E5FF] rounded-[2px] space-y-3">
                            <div className="flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 text-[#C8FF00] shrink-0" />
                              <span className="text-[11px] font-black uppercase text-[#00E5FF] tracking-wide">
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

                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2 bg-[#141822] px-3.5 py-2.5 rounded-[2px] border-2 border-[#FAFAFA]/30">
                                <div className="min-w-0">
                                  <span className="text-[9px] font-black uppercase text-[#9CA3AF] block">Email</span>
                                  <span className="text-xs font-black text-[#FAFAFA] font-mono truncate block">
                                    {generatedAccount.email}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleCopyField('email', generatedAccount.email)}
                                  className="neo-btn-sm px-2.5 py-1 bg-[#0B0D12] hover:bg-[#C8FF00] text-[10px] font-black text-[#FAFAFA] hover:text-[#0B0D12] flex items-center gap-1 shrink-0 cursor-pointer"
                                >
                                  {copiedField === 'email' ? (
                                    <><Check className="w-3 h-3 text-[#C8FF00]" /><span>Disalin</span></>
                                  ) : (
                                    <><Copy className="w-3 h-3" /><span>Salin</span></>
                                  )}
                                </button>
                              </div>

                              <div className="flex items-center justify-between gap-2 bg-[#141822] px-3.5 py-2.5 rounded-[2px] border-2 border-[#FAFAFA]/30">
                                <div className="min-w-0">
                                  <span className="text-[9px] font-black uppercase text-[#9CA3AF] block">Password</span>
                                  <span className="text-xs font-black text-[#C8FF00] font-mono truncate block">
                                    {generatedAccount.password}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleCopyField('password', generatedAccount.password)}
                                  className="neo-btn-sm px-2.5 py-1 bg-[#0B0D12] hover:bg-[#C8FF00] text-[10px] font-black text-[#FAFAFA] hover:text-[#0B0D12] flex items-center gap-1 shrink-0 cursor-pointer"
                                >
                                  {copiedField === 'password' ? (
                                    <><Check className="w-3 h-3 text-[#C8FF00]" /><span>Disalin</span></>
                                  ) : (
                                    <><Copy className="w-3 h-3" /><span>Salin</span></>
                                  )}
                                </button>
                              </div>
                            </div>

                            <p className="text-[11px] font-bold text-[#9CA3AF]">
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
                        <label className="block text-[11px] font-black text-[#9CA3AF] uppercase mb-1.5 tracking-wider">
                          {pick({
                            id: 'NOMOR WHATSAPP (OPSIONAL UNTUK NOTIFIKASI)',
                            en: 'WHATSAPP NUMBER (OPTIONAL FOR ALERTS)',
                            zh: 'WHATSAPP 号码（选填）',
                            ms: 'NOMBOR WHATSAPP (PILIHAN)',
                          })}
                        </label>
                        <input
                          type="tel"
                          placeholder="08123456789"
                          value={customerWhatsApp}
                          onChange={(e) => setCustomerWhatsApp(e.target.value)}
                          className="neo-input w-full px-4 py-3 text-sm font-bold"
                        />
                      </div>
                    </div>
                  </section>
                </Reveal>

                <Reveal immediate delayMs={200} durationMs={1000}>
                  <section className="neo-card p-5 sm:p-7">
                    <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-tight text-[#FAFAFA] font-display mb-4">
                      {pick({
                        id: 'PILIH METODE PEMBAYARAN',
                        en: 'SELECT PAYMENT METHOD',
                        zh: '选择付款方式',
                        ms: 'PILIH KAEDAH PEMBAYARAN',
                      })}
                    </h2>

                    <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('QRIS')}
                        className={`py-4 px-4 rounded-[2px] flex flex-col items-center justify-center gap-1 cursor-pointer border-[2.5px] ${
                          !isUsdtSelected
                            ? 'bg-[#C8FF00] text-[#0B0D12] border-[#0B0D12] shadow-[5px_5px_0px_#000000]'
                            : 'bg-[#0B0D12] text-[#FAFAFA] border-[#FAFAFA]/40 hover:border-[#C8FF00]'
                        }`}
                      >
                        <span className="text-sm font-black uppercase tracking-wide">DYNAMIC QRIS</span>
                        <span className={`text-[10px] font-bold uppercase ${!isUsdtSelected ? 'text-[#0B0D12]/80' : 'text-[#9CA3AF]'}`}>
                          AUTO AMOUNT • IDR
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('USDT_BEP20')}
                        className={`py-4 px-4 rounded-[2px] flex flex-col items-center justify-center gap-1 cursor-pointer border-[2.5px] ${
                          isUsdtSelected
                            ? 'bg-[#00E5FF] text-[#0B0D12] border-[#0B0D12] shadow-[5px_5px_0px_#000000]'
                            : 'bg-[#0B0D12] text-[#FAFAFA] border-[#FAFAFA]/40 hover:border-[#00E5FF]'
                        }`}
                      >
                        <span className="text-sm font-black uppercase tracking-wide">USDT (BEP20)</span>
                        <span className={`text-[10px] font-bold uppercase ${isUsdtSelected ? 'text-[#0B0D12]/80' : 'text-[#9CA3AF]'}`}>
                          BNB SMART CHAIN
                        </span>
                      </button>
                    </div>
                  </section>
                </Reveal>
              </div>

              {/* RIGHT COLUMN: RINGKASAN PESANAN & HIGHLIGHTED UNIQUE CODE */}
              <aside className="lg:col-span-5 lg:sticky lg:top-24">
                <Reveal immediate delayMs={300} durationMs={1050}>
                  <section className="neo-card-lime p-5 sm:p-7">
                    <h2 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-[#FAFAFA] font-display mb-4">
                      {pick({ id: 'RINGKASAN PESANAN', en: 'ORDER SUMMARY', zh: '订单摘要', ms: 'RINGKASAN PESANAN' })}
                    </h2>

                    <span className="text-[10px] font-black uppercase tracking-wider text-[#9CA3AF] block mb-2.5">
                      {pick({
                        id: `PRODUK YANG DIPILIH (${items.length} ITEM):`,
                        en: `SELECTED PRODUCTS (${items.length} ITEMS):`,
                        zh: `已选商品 (${items.length} 件):`,
                        ms: `PRODUK YANG DIPILIH (${items.length} ITEM):`,
                      })}
                    </span>

                    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 mb-5 slim-scrollbar">
                      {items.map((item, idx) => {
                        const catalogProduct =
                          FLASH_SALE_PRODUCTS.find((p) => p.id === item.product.id) ||
                          ALL_PRODUCTS.find((p) => p.id === item.product.id) ||
                          item.product;
                        const locProd = localizeProduct(catalogProduct, language);
                        const itemNormalUnitIdr =
                          item.product.selectedTier?.price ??
                          catalogProduct.priceIdr ??
                          item.product.priceIdr ??
                          convertUsdToIdr(item.finalPriceUsd);
                        const itemStoreOriginalUnitIdr = !item.product.selectedTier
                          ? catalogProduct.originalPriceIdr ||
                            item.product.originalPriceIdr ||
                            (catalogProduct.originalPriceUsd
                              ? convertUsdToIdr(catalogProduct.originalPriceUsd)
                              : 0)
                          : 0;
                        const itemPricing = resolveResellerDisplayPricing({
                          sellingPriceIdr: itemNormalUnitIdr,
                          originalPriceIdr: itemStoreOriginalUnitIdr,
                          isApprovedReseller,
                        });
                        const itemBaseIdr = itemPricing.finalPriceIdr;

                        return (
                          <div key={idx} className="neo-card-sm p-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <BrandLogo
                                brand={item.product.brand}
                                size="sm"
                                imageUrl={catalogProduct.imageUrl}
                                alt={locProd.name}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h3 className="font-black text-[#FAFAFA] text-xs sm:text-sm uppercase font-display truncate">
                                    {locProd.name}
                                  </h3>
                                  {itemPricing.isResellerDiscountApplied && (
                                    <span className="text-[9px] font-black bg-[#00E5FF] text-[#0B0D12] px-1.5 py-0.5 rounded-[2px]">
                                      Reseller -20%
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-[#9CA3AF] font-bold block">
                                  Qty: {item.quantity} • {item.product.selectedTier?.label || locProd.durationBadge}
                                </span>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-black text-[#C8FF00] text-xs sm:text-sm font-mono block">
                                {formatPriceByLanguage(itemBaseIdr * item.quantity, language)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Price Breakdown */}
                    <div className="space-y-2.5 text-xs sm:text-sm pt-3 border-t-2 border-[#FAFAFA]/15">
                      <div className="flex items-center justify-between text-[#9CA3AF] font-bold">
                        <span>{pick({ id: 'Harga Produk:', en: 'Base Product Price:', zh: '商品小计:', ms: 'Harga Produk:' })}</span>
                        <span className="font-black text-[#FAFAFA] font-mono">
                          {isUsdtSelected
                            ? formatUsdt(
                                resellerDiscountTotalIdr > 0
                                  ? convertIdrToUsdt(normalSubtotalIdr)
                                  : previewTotalUsdt
                              )
                            : formatIdr(resellerDiscountTotalIdr > 0 ? normalSubtotalIdr : baseTotalIdr)}
                        </span>
                      </div>

                      {resellerDiscountTotalIdr > 0 && (
                        <div className="flex items-center justify-between text-[#00E5FF] font-black">
                          <span>Diskon Reseller (-20%):</span>
                          <span className="font-mono">
                            -
                            {isUsdtSelected
                              ? formatUsdt(convertIdrToUsdt(resellerDiscountTotalIdr))
                              : formatIdr(resellerDiscountTotalIdr)}
                          </span>
                        </div>
                      )}

                      {isUsdtSelected ? (
                        <div className="flex items-center justify-between text-[#9CA3AF] font-bold">
                          <span>{pick({ id: 'Jaringan:', en: 'Network:', zh: '网络:', ms: 'Rangkaian:' })}</span>
                          <span className="font-black text-[#00E5FF] font-mono text-xs">
                            BEP20 • 0 USDT Fee
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between text-[#9CA3AF] font-bold">
                          <span className="flex items-center gap-1.5">
                            <span>{pick({ id: 'Kode Unik Verifikasi:', en: 'Unique Code:', zh: '唯一验证码:', ms: 'Kod Unik:' })}</span>
                            <span className="text-[10px] bg-[#C8FF00] text-[#0B0D12] px-1.5 py-0.5 rounded-[2px] font-mono font-black">
                              +{uniqueCode}
                            </span>
                          </span>
                          <span className="font-black text-[#C8FF00] font-mono">
                            +{formatIdr(uniqueCode)}
                          </span>
                        </div>
                      )}

                      {/* Final Exact Total */}
                      <div className="flex items-baseline justify-between pt-3.5 mt-2 border-t-2 border-[#FAFAFA]">
                        <span className="text-sm sm:text-base font-black text-[#FAFAFA] uppercase">
                          {pick({ id: 'Total Exact:', en: 'Exact Total:', zh: '应付总额:', ms: 'Jumlah Tepat:' })}
                        </span>
                        <div className="text-right">
                          <span className="text-xl sm:text-2xl font-black font-mono block">
                            {isUsdtSelected ? (
                              <span className="text-[#00E5FF]">{formatUsdt(previewTotalUsdt)}</span>
                            ) : (
                              renderHighlightedIdr(previewFinalTotalIdr)
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoadingCheckout}
                      className="neo-btn-lime w-full mt-5 py-4 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isLoadingCheckout ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>
                            {isUsdtSelected ? 'PREPARING USDT WALLET...' : 'GENERATING DYNAMIC QRIS...'}
                          </span>
                        </>
                      ) : (
                        <span>
                          {isUsdtSelected
                            ? pick({ id: 'LANJUT KE USDT (BEP20)', en: 'CONTINUE TO USDT', zh: '继续 USDT 支付', ms: 'TERUSKAN KE USDT' })
                            : pick({ id: 'GENERATE DYNAMIC QRIS', en: 'GENERATE DYNAMIC QRIS', zh: '生成动态 QRIS', ms: 'JANA DYNAMIC QRIS' })}
                        </span>
                      )}
                    </button>
                  </section>
                </Reveal>
              </aside>
            </form>
          </div>
        )}

        {/* ========================================================
            HALAMAN 2: SCANNER-SAFE DYNAMIC QRIS & UPLOAD BUKTI
           ======================================================== */}
        {step === 'payment' && activeOrder && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
            {/* ORDER ID BANNER */}
            <Reveal immediate delayMs={100} durationMs={950}>
              <div className="neo-card px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-sm sm:text-base font-black text-[#C8FF00] font-mono uppercase">
                    ORDER ID: #{activeOrder.orderNumber}
                  </span>
                  <span className="text-[11px] font-bold text-[#9CA3AF] uppercase">
                    • {activeOrder.customerEmail}
                  </span>
                  {timeLeft === 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveOrder(null);
                        setQrisPayload('');
                        setUniqueCode(Math.floor(100 + Math.random() * 900));
                        setStep('form');
                      }}
                      className="neo-btn-lime px-3 py-1 text-[10px] font-black uppercase cursor-pointer"
                    >
                      Waktu Habis • Buat Ulang
                    </button>
                  )}
                </div>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              {/* LEFT COLUMN: QRIS OR USDT CARD */}
              <Reveal immediate delayMs={200} durationMs={980}>
                {activeOrder.paymentMethodCode === 'USDT_BEP20' ? (
                  <section className="neo-card p-5 sm:p-7 flex flex-col items-center text-center">
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <span className="bg-[#C8FF00] text-[#0B0D12] text-[11px] font-black px-3 py-1 rounded-[2px] border-2 border-[#0B0D12]">
                        BNB SMART CHAIN
                      </span>
                      <span className="bg-[#00E5FF] text-[#0B0D12] text-[11px] font-black px-3 py-1 rounded-[2px] border-2 border-[#0B0D12]">
                        USDT (BEP20)
                      </span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-[#FAFAFA] font-display mb-4">
                      VELOAI • CRYPTO WALLET
                    </h2>

                    {/* SCANNER-SAFE WHITE CONTAINER */}
                    <div className="bg-[#FFFFFF] p-5 sm:p-6 rounded-[2px] border-[3px] border-[#000000] shadow-[6px_6px_0px_#C8FF00] max-w-[280px] w-full flex flex-col items-center">
                      <img
                        src="/foto/usdt-bep20.png"
                        alt="QR Wallet USDT (BEP20)"
                        className="w-full h-auto max-w-[220px] aspect-square object-contain"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadQrImage}
                      className="neo-btn-sm mt-5 px-5 py-2.5 bg-[#0B0D12] hover:bg-[#C8FF00] text-[#FAFAFA] hover:text-[#0B0D12] text-xs font-black uppercase tracking-wide flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4 stroke-[2.5]" />
                      <span>SIMPAN / DOWNLOAD QR</span>
                    </button>

                    <div className="w-full mt-4 px-3 py-2 bg-[#0B0D12] border-2 border-[#C8FF00] rounded-[2px] text-[11px] font-black text-[#C8FF00]">
                      ⚠️ Wajib kirim lewat jaringan: {USDT_BEP20_NETWORK}
                    </div>

                    <div className="w-full mt-3 bg-[#0B0D12] border-2 border-[#FAFAFA]/40 rounded-[2px] p-3.5 text-left">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-black uppercase text-[#9CA3AF]">
                          ALAMAT WALLET USDT (BEP20):
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyField(
                              'wallet',
                              activeOrder.cryptoWalletAddress || USDT_BEP20_WALLET_ADDRESS
                            )
                          }
                          className="neo-btn-sm px-2.5 py-1 bg-[#141822] hover:bg-[#C8FF00] text-[10px] font-black uppercase text-[#FAFAFA] hover:text-[#0B0D12] flex items-center gap-1 cursor-pointer"
                        >
                          {copiedField === 'wallet' ? (
                            <><Check className="w-3 h-3 text-[#C8FF00]" /><span>DISALIN</span></>
                          ) : (
                            <><Copy className="w-3 h-3" /><span>SALIN</span></>
                          )}
                        </button>
                      </div>
                      <div className="bg-[#141822] px-3 py-2 rounded-[2px] border border-[#FAFAFA]/20 font-mono text-xs font-black text-[#FAFAFA] break-all allow-select">
                        {activeOrder.cryptoWalletAddress || USDT_BEP20_WALLET_ADDRESS}
                      </div>
                    </div>

                    <div className="w-full mt-3 bg-[#0B0D12] border-2 border-[#00E5FF] rounded-[2px] p-4 flex items-center justify-between gap-3 text-left">
                      <div>
                        <span className="text-[10px] font-black uppercase text-[#9CA3AF] block">
                          NOMINAL TEPAT USDT:
                        </span>
                        <span className="text-2xl sm:text-3xl font-black text-[#00E5FF] font-mono block mt-0.5">
                          {formatUsdt(activeOrder.totalUsdt || 0)}
                        </span>
                        <span className="text-[11px] font-bold text-[#9CA3AF] font-mono">
                          ≈ {formatIdr(activeOrder.finalTotalIdr)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyField('usdt_amount', Number(activeOrder.totalUsdt || 0).toFixed(2))
                        }
                        className="neo-btn-sm px-3.5 py-2 bg-[#141822] hover:bg-[#C8FF00] text-xs font-black uppercase text-[#FAFAFA] hover:text-[#0B0D12] flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        {copiedField === 'usdt_amount' ? (
                          <><Check className="w-3.5 h-3.5 text-[#C8FF00]" /><span>DISALIN</span></>
                        ) : (
                          <><Copy className="w-3.5 h-3.5" /><span>SALIN</span></>
                        )}
                      </button>
                    </div>
                  </section>
                ) : (
                  /* SCANNER-SAFE DYNAMIC QRIS CARD */
                  <section className="neo-card-lime p-5 sm:p-7 flex flex-col items-center text-center">
                    <div className="flex items-center justify-center gap-2 mb-3">
                      <span className="bg-[#00E5FF] text-[#0B0D12] text-[11px] font-black px-3 py-1 rounded-[2px] border-2 border-[#0B0D12] tracking-wide uppercase">
                        DYNAMIC QRIS EMVCO
                      </span>
                      <span className="bg-[#C8FF00] text-[#0B0D12] text-[11px] font-black px-3 py-1 rounded-[2px] border-2 border-[#0B0D12] tracking-wide uppercase">
                        AUTO-FILL NOMINAL
                      </span>
                    </div>

                    <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-[#FAFAFA] font-display mb-1">
                      SCAN QRIS UNTUK BAYAR
                    </h2>
                    <p className="text-[11px] font-bold text-[#9CA3AF] mb-5">
                      Nominal exact sudah tertanam otomatis di dalam QRIS (GoPay, OVO, DANA, ShopeePay, m-Banking).
                    </p>

                    {/* STRICT PURE-WHITE SCANNER-SAFE QR CONTAINER (>= 20px QUIET ZONE) */}
                    <div
                      ref={qrContainerRef}
                      className="bg-[#FFFFFF] p-6 rounded-[2px] border-[3px] border-[#000000] shadow-[6px_6px_0px_#C8FF00] max-w-[300px] w-full flex flex-col items-center"
                    >
                      {qrisPayload ? (
                        <QRCodeSVG
                          value={qrisPayload}
                          size={248}
                          level="M"
                          bgColor="#FFFFFF"
                          fgColor="#000000"
                          includeMargin={false}
                          className="w-full h-auto max-w-[248px] aspect-square"
                        />
                      ) : (
                        <img
                          src="/foto/qris.png"
                          alt="Dynamic QRIS"
                          className="w-full h-auto object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/qris.png';
                          }}
                        />
                      )}
                      <span className="mt-3 text-[10px] font-black uppercase tracking-widest text-[#0B0D12] font-mono">
                        NMID: ID1025428862870
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadQrImage}
                      className="neo-btn-sm mt-5 px-5 py-2.5 bg-[#0B0D12] hover:bg-[#C8FF00] text-[#FAFAFA] hover:text-[#0B0D12] text-xs font-black uppercase tracking-wide flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4 stroke-[2.5]" />
                      <span>SIMPAN / DOWNLOAD QRIS</span>
                    </button>

                    {/* PRICE BREAKDOWN + HIGHLIGHTED UNIQUE CODE */}
                    <div className="w-full mt-5 bg-[#0B0D12] border-[2.5px] border-[#FAFAFA] rounded-[2px] p-4 space-y-2.5 text-left">
                      <div className="flex items-center justify-between text-xs font-bold text-[#9CA3AF]">
                        <span>Harga Produk:</span>
                        <span className="font-mono text-[#FAFAFA]">{formatIdr(activeOrder.totalIdr)}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-bold text-[#9CA3AF]">
                        <span>Kode Unik Transaksi:</span>
                        <span className="font-mono font-black text-[#0B0D12] bg-[#C8FF00] px-2 py-0.5 rounded-[2px]">
                          +{activeOrder.uniqueCode}
                        </span>
                      </div>
                      <div className="pt-2.5 border-t-2 border-[#FAFAFA]/20 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-black uppercase text-[#9CA3AF] block">
                            TOTAL EXACT (PERHATIKAN 3 DIGIT TERAKHIR):
                          </span>
                          <span className="text-2xl sm:text-3xl font-black font-mono block mt-0.5">
                            {renderHighlightedIdr(activeOrder.finalTotalIdr)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyField('idr_amount', String(activeOrder.finalTotalIdr))}
                          className="neo-btn-sm px-3 py-2 bg-[#141822] hover:bg-[#C8FF00] text-[#FAFAFA] hover:text-[#0B0D12] text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          {copiedField === 'idr_amount' ? (
                            <><Check className="w-3.5 h-3.5 text-[#C8FF00]" /><span>DISALIN</span></>
                          ) : (
                            <><Copy className="w-3.5 h-3.5" /><span>SALIN</span></>
                          )}
                        </button>
                      </div>
                    </div>
                  </section>
                )}
              </Reveal>

              {/* RIGHT COLUMN: UPLOAD BUKTI + SUPPORT */}
              <Reveal immediate delayMs={320} durationMs={1000} className="space-y-6">
                <section className="neo-card p-5 sm:p-7 space-y-5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-[2px] bg-[#0B0D12] border-[2px] border-[#C8FF00] text-[#C8FF00] flex items-center justify-center shrink-0">
                      <UploadCloud className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold uppercase tracking-tight text-[#FAFAFA] font-display">
                      {pick({
                        id: 'UPLOAD BUKTI PEMBAYARAN',
                        en: 'UPLOAD PAYMENT PROOF',
                        zh: '上传付款凭证',
                        ms: 'MUAT NAIK PEMBAYARAN',
                      })}
                    </h2>
                  </div>

                  <input
                    type="file"
                    ref={proofFileInputRef}
                    onChange={handleFileInputChange}
                    accept={PROOF_FILE_INPUT_ACCEPT}
                    className="hidden"
                  />

                  {proofImage ? (
                    <div className="p-4 bg-[#0B0D12] rounded-[2px] border-[2.5px] border-[#C8FF00] flex items-center gap-4">
                      <div className="w-20 h-20 rounded-[2px] overflow-hidden bg-[#141822] border-2 border-[#FAFAFA] shrink-0 flex items-center justify-center">
                        <img src={proofImage} alt="Bukti Transfer" className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-[#C8FF00] text-xs font-black uppercase">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Bukti Siap Diverifikasi</span>
                        </div>
                        <p className="text-xs text-[#9CA3AF] truncate font-mono font-bold">
                          {proofFileName || 'bukti_transfer.png'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setProofImage('');
                            setProofFileName('');
                            if (proofFileInputRef.current) proofFileInputRef.current.value = '';
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-rose-400 font-black uppercase tracking-wider cursor-pointer pt-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus &amp; Ganti Foto</span>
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
                      className={`p-6 sm:p-8 rounded-[2px] border-[2.5px] border-dashed text-center cursor-pointer flex flex-col items-center justify-center transition-all ${
                        isDraggingProof
                          ? 'border-[#C8FF00] bg-[#C8FF00]/10'
                          : 'border-[#FAFAFA]/40 bg-[#0B0D12] hover:border-[#C8FF00]'
                      }`}
                    >
                      <span className="neo-btn-sm px-5 py-2.5 bg-[#141822] text-[#FAFAFA] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5 text-[#C8FF00]" />
                        <span>UPLOAD BUKTI TRANSFER</span>
                      </span>
                      <span className="text-[11px] text-[#9CA3AF] font-bold mt-2.5">
                        Klik atau drag screenshot bukti transfer QRIS (JPG/PNG)
                      </span>
                    </div>
                  )}

                  {proofError && (
                    <div className="p-3 bg-rose-950/80 border-2 border-rose-500 rounded-[2px] flex items-center gap-2 text-xs text-rose-200 font-bold">
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                      <span>{proofError}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    id="btn-confirm-payment"
                    onClick={handleConfirmPayment}
                    disabled={isVerifyingPayment}
                    className="neo-btn-lime w-full py-4 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isVerifyingPayment ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>MEMVERIFIKASI &amp; MENGIRIM BUKTI...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 stroke-[3]" />
                        <span>KIRIM BUKTI &amp; SELESAIKAN PESANAN</span>
                      </>
                    )}
                  </button>
                </section>

                {/* Support Card */}
                <section className="neo-card p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-[2px] velo-cyber-gradient border-2 border-[#0B0D12] text-[#0B0D12] flex items-center justify-center shrink-0">
                      <Send className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-[#FAFAFA] font-display truncate uppercase">
                        VeloAI Support 24/7
                      </h3>
                      <p className="text-xs font-bold text-[#9CA3AF] truncate">
                        Bantuan &amp; Konfirmasi Instan
                      </p>
                    </div>
                  </div>

                  <a
                    href="https://t.me/buybitsofficial"
                    target="_blank"
                    rel="noreferrer"
                    className="neo-btn-sm px-4 py-2.5 bg-[#00E5FF] text-[#0B0D12] border-[#0B0D12] text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span>CHAT</span>
                    <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
                  </a>
                </section>
              </Reveal>
            </div>
          </div>
        )}

        {/* ========================================================
            HALAMAN 3: SELESAI (PEMBAYARAN BERHASIL)
           ======================================================== */}
        {step === 'success' && completedOrder && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            <Reveal immediate delayMs={100} durationMs={1000}>
              <section className="neo-card-lime p-6 sm:p-10">
                <div className="text-center flex flex-col items-center">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-[2px] bg-[#C8FF00] border-[3px] border-[#0B0D12] shadow-[5px_5px_0px_#000000] flex items-center justify-center mb-4">
                    <Check className="w-9 h-9 sm:w-11 sm:h-11 text-[#0B0D12] stroke-[3.5]" />
                  </div>

                  <h1 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#FAFAFA] font-display">
                    PEMBAYARAN BERHASIL!
                  </h1>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] font-medium mt-1.5">
                    Terima kasih telah bertransaksi di VeloAI — The AI Marketplace.
                  </p>

                  <div className="mt-4 inline-flex items-center px-4 py-1.5 rounded-[2px] bg-[#0B0D12] border-[2px] border-[#C8FF00] text-[11px] font-black uppercase tracking-wider text-[#C8FF00]">
                    STATUS: LUNAS &amp; SELESAI
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 mt-8">
                  <div className="neo-card-sm p-5 flex flex-col justify-between gap-4">
                    <div>
                      <h2 className="text-xs font-black uppercase tracking-wider text-[#C8FF00] font-display mb-3">
                        DETAIL PRODUK &amp; KREDENSIAL
                      </h2>

                      <div className="space-y-2.5">
                        {completedOrder.items.map((item, idx) => {
                          const catalogProduct =
                            FLASH_SALE_PRODUCTS.find((p) => p.id === item.product.id) ||
                            ALL_PRODUCTS.find((p) => p.id === item.product.id) ||
                            item.product;
                          const locProd = localizeProduct(catalogProduct, language);
                          const duration = item.product.selectedTier?.label || locProd.durationBadge;
                          const itemTotalIdr =
                            (item.finalPriceIdr ??
                              item.product.selectedTier?.price ??
                              item.product.priceIdr ??
                              0) * item.quantity;

                          return (
                            <div
                              key={idx}
                              className="bg-[#141822] border-2 border-[#FAFAFA]/30 rounded-[2px] p-3 flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-[2px] bg-[#0B0D12] border border-[#C8FF00] flex items-center justify-center shrink-0">
                                  <Star className="w-4 h-4 text-[#C8FF00]" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs font-black uppercase text-[#FAFAFA] font-display truncate">
                                    {locProd.name}
                                  </div>
                                  <div className="text-[10px] font-bold text-[#9CA3AF]">
                                    {item.quantity} ITEM • {duration}
                                  </div>
                                </div>
                              </div>
                              <span className="text-xs font-black text-[#C8FF00] font-mono shrink-0">
                                {formatIdr(itemTotalIdr)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="bg-[#141822] border-2 border-[#00E5FF]/50 rounded-[2px] p-3.5 space-y-2">
                      <span className="text-[10px] font-black uppercase tracking-wide text-[#00E5FF] block">
                        KREDENSIAL DIKIRIM KE:
                      </span>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-[#FAFAFA]">
                        <span className="inline-flex items-center gap-1.5 font-mono break-all">
                          <Mail className="w-3.5 h-3.5 text-[#C8FF00] shrink-0" />
                          <span>{completedOrder.customerEmail}</span>
                        </span>
                        {completedOrder.customerWhatsApp && (
                          <span className="inline-flex items-center gap-1.5 font-mono">
                            <Phone className="w-3.5 h-3.5 text-[#C8FF00] shrink-0" />
                            <span>{completedOrder.customerWhatsApp}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="neo-card-sm p-5 relative overflow-hidden flex flex-col justify-between">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute right-5 top-1/2 -translate-y-1/2 -rotate-12 border-[3px] border-[#C8FF00] bg-[#0B0D12]/90 text-[#C8FF00] px-3.5 py-1 rounded-[2px] text-sm sm:text-base font-black uppercase tracking-wider z-10"
                    >
                      LUNAS / PAID
                    </div>

                    <div>
                      <h2 className="text-xs font-black uppercase tracking-wider text-[#C8FF00] font-display mb-3.5">
                        RINGKASAN TRANSAKSI
                      </h2>

                      <div className="space-y-2.5 text-xs relative z-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#9CA3AF] font-bold">No. Invoice:</span>
                          <span className="font-black text-[#FAFAFA] font-mono text-right">
                            {formatInvoiceCode(completedOrder)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#9CA3AF] font-bold">Metode:</span>
                          <span className="font-black text-[#FAFAFA] text-right">
                            {completedOrder.paymentMethodCode === 'USDT_BEP20'
                              ? 'USDT (BEP20)'
                              : 'Dynamic QRIS'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#9CA3AF] font-bold">Waktu:</span>
                          <span className="font-black text-[#FAFAFA] text-right">
                            {formatPaymentDateTime(completedOrder)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#9CA3AF] font-bold">Kode Unik:</span>
                          <span className="font-black text-[#C8FF00] font-mono text-right">
                            {completedOrder.paymentMethodCode === 'USDT_BEP20'
                              ? '0 USDT'
                              : `+${completedOrder.uniqueCode || 0}`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-baseline justify-between pt-3.5 mt-4 border-t-2 border-[#FAFAFA]/30 relative z-0">
                      <span className="text-sm font-black text-[#FAFAFA]">Total Bayar:</span>
                      <span className="text-lg sm:text-xl font-black text-[#C8FF00] font-mono">
                        {completedOrder.paymentMethodCode === 'USDT_BEP20' && completedOrder.totalUsdt
                          ? formatUsdt(completedOrder.totalUsdt)
                          : formatIdr(completedOrder.finalTotalIdr)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex flex-col items-center gap-3 max-w-md mx-auto">
                  <button
                    type="button"
                    onClick={onBackToCatalog}
                    className="neo-btn-lime w-full py-3.5 text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Home className="w-4 h-4 stroke-[2.75]" />
                    <span>KEMBALI KE KATALOG VELOAI</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadInvoiceReceipt}
                    className="neo-btn w-full py-3.5 bg-[#0B0D12] hover:bg-[#141822] text-[#FAFAFA] text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>DOWNLOAD STRUK / INVOICE</span>
                  </button>
                </div>
              </section>
            </Reveal>
          </div>
        )}
        </PageTransition>
      </main>
    </div>
  );
};
