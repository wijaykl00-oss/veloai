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
  FileImage,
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
import { useLanguage } from '../context/LanguageContext';
import { Language } from '../i18n/translations';
import { localizeProduct } from '../i18n/productTranslations';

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

  // Smooth scroll to top whenever checkout opens or step changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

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

  const baseTotalIdr = items.reduce(
    (sum, item) =>
      sum +
      (item.product.selectedTier?.price ??
        item.product.priceIdr ??
        convertUsdToIdr(item.finalPriceUsd)) *
        item.quantity,
    0
  );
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

  return (
    <div className="min-h-screen checkout-neobrutal-bg text-black font-space checkout-page-animate flex flex-col">
      {/* ==========================================================
          MINIMALIST STICKY CHECKOUT HEADER (ALL 3 STEPS)
         ========================================================== */}
      <header className="sticky top-0 z-40 bg-white border-b-2 border-black shadow-[0_3px_0px_#000]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* LEFT: Back button + Divider + Store Name */}
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              {step === 'payment' ? (
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-black hover:text-[#DC2626] cursor-pointer px-2 py-1.5 rounded-lg"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    {pick({
                      id: 'UBAH DATA',
                      en: 'EDIT INFO',
                      zh: '修改信息',
                      ms: 'UBAH DATA',
                    })}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBackToCatalog}
                  className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-black hover:text-[#DC2626] cursor-pointer px-2 py-1.5 rounded-lg"
                >
                  <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                  <span>
                    {pick({
                      id: 'KEMBALI KE KATALOG',
                      en: 'BACK TO CATALOG',
                      zh: '返回商品目录',
                      ms: 'KEMBALI KE KATALOG',
                    })}
                  </span>
                </button>
              )}

              <span className="h-5 w-[2px] bg-black hidden sm:inline-block" />

              <span className="text-sm sm:text-base font-black uppercase tracking-tight text-black font-display truncate hidden sm:inline-block">
                TOKO KELONTONG
              </span>
            </div>

            {/* CENTER: 3-Step Progress Stepper (Desktop inline) */}
            <nav
              aria-label="Checkout Steps"
              className="hidden lg:flex items-center gap-2 text-[11px] font-black uppercase tracking-wider"
            >
              {/* Step 1 */}
              <div
                className={`px-3.5 py-1.5 rounded-lg border-2 border-black flex items-center gap-1.5 transition-all duration-500 ${
                  currentStepNumber === 1
                    ? 'bg-[#DC2626] text-white shadow-[3px_3px_0px_#000]'
                    : 'bg-white text-black shadow-[2px_2px_0px_#000]'
                }`}
              >
                {currentStepNumber > 1 && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                <span>1. DETAIL PESANAN</span>
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />

              {/* Step 2 */}
              <div
                className={`px-3.5 py-1.5 rounded-lg border-2 border-black flex items-center gap-1.5 transition-all duration-500 ${
                  currentStepNumber === 2
                    ? 'bg-[#DC2626] text-white shadow-[3px_3px_0px_#000]'
                    : currentStepNumber > 2
                    ? 'bg-white text-black shadow-[2px_2px_0px_#000]'
                    : 'bg-white text-neutral-600'
                }`}
              >
                {currentStepNumber > 2 && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                <span>2. PEMBAYARAN</span>
              </div>

              <ArrowRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />

              {/* Step 3 */}
              <div
                className={`px-3.5 py-1.5 rounded-lg border-2 border-black flex items-center gap-1.5 transition-all duration-500 ${
                  currentStepNumber === 3
                    ? 'bg-[#DC2626] text-white shadow-[3px_3px_0px_#000]'
                    : 'bg-white text-neutral-600'
                }`}
              >
                {currentStepNumber === 3 && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                <span>3. SELESAI</span>
              </div>
            </nav>

            {/* RIGHT: Order ID Pill (Step 1 & 3) OR Countdown Timer Pill (Step 2) */}
            <div>
              {step === 'payment' ? (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border-2 border-[#DC2626] text-[#DC2626] shadow-[2px_2px_0px_#DC2626] text-xs font-black font-mono whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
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
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border-2 border-black text-black shadow-[2px_2px_0px_#000] text-xs font-black font-mono whitespace-nowrap">
                  <span>ID PESANAN: {headerOrderNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* Mobile / Tablet 3-Step Progress Stepper Row */}
          <nav
            aria-label="Checkout Steps Mobile"
            className="flex lg:hidden items-center justify-center gap-1.5 mt-3 pt-2.5 border-t border-neutral-200 text-[10px] font-black uppercase tracking-wide flex-wrap"
          >
            <div
              className={`px-2.5 py-1 rounded-md border-2 border-black flex items-center gap-1 ${
                currentStepNumber === 1
                  ? 'bg-[#DC2626] text-white shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-black'
              }`}
            >
              {currentStepNumber > 1 && <Check className="w-3 h-3 stroke-[3]" />}
              <span>1. DETAIL</span>
            </div>
            <ArrowRight className="w-3 h-3 text-neutral-400 shrink-0" />
            <div
              className={`px-2.5 py-1 rounded-md border-2 border-black flex items-center gap-1 ${
                currentStepNumber === 2
                  ? 'bg-[#DC2626] text-white shadow-[2px_2px_0px_#000]'
                  : currentStepNumber > 2
                  ? 'bg-white text-black'
                  : 'bg-white text-neutral-500'
              }`}
            >
              {currentStepNumber > 2 && <Check className="w-3 h-3 stroke-[3]" />}
              <span>2. BAYAR</span>
            </div>
            <ArrowRight className="w-3 h-3 text-neutral-400 shrink-0" />
            <div
              className={`px-2.5 py-1 rounded-md border-2 border-black flex items-center gap-1 ${
                currentStepNumber === 3
                  ? 'bg-[#DC2626] text-white shadow-[2px_2px_0px_#000]'
                  : 'bg-white text-neutral-500'
              }`}
            >
              {currentStepNumber === 3 && <Check className="w-3 h-3 stroke-[3]" />}
              <span>3. SELESAI</span>
            </div>
          </nav>
        </div>
      </header>

      {/* ==========================================================
          MAIN STEP CONTENT AREA
         ========================================================== */}
      <main className="flex-1 w-full">
        {/* ========================================================
            HALAMAN 1: DETAIL PESANAN & METODE PEMBAYARAN
           ======================================================== */}
        {step === 'form' && (
          <div
            key="step-form"
            className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 checkout-step-animate"
          >
            <form
              onSubmit={handleProceedToPayment}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
            >
              {/* LEFT COLUMN (~60%): DATA PENERIMA + PILIH METODE PEMBAYARAN */}
              <div className="lg:col-span-7 space-y-6">
                {/* Card 1: DATA PENERIMA */}
                <section className="neo-card rounded-2xl p-5 sm:p-7 neo-scroll-reveal">
                  <div className="mb-4">
                    <span className="inline-block text-[10px] font-black text-[#DC2626] bg-white border-2 border-black shadow-[2px_2px_0px_#000] px-3 py-0.5 rounded-full uppercase tracking-wider">
                      {pick({
                        id: 'LANGKAH 1 DARI 2',
                        en: 'STEP 1 OF 2',
                        zh: '第 1 步 / 共 2 步',
                        ms: 'LANGKAH 1 DARIPADA 2',
                      })}
                    </span>
                    <h1 className="text-lg sm:text-xl font-black uppercase tracking-tight text-black font-display mt-3">
                      {pick({
                        id: 'DATA PENERIMA',
                        en: 'RECIPIENT DETAILS',
                        zh: '收件人信息',
                        ms: 'MAKLUMAT PENERIMA',
                      })}
                    </h1>
                  </div>

                  {checkoutError && (
                    <div className="mb-4 p-3.5 bg-rose-100 border-2 border-[#DC2626] rounded-xl flex items-center gap-2.5 text-xs text-rose-950 font-bold shadow-[3px_3px_0px_#DC2626]">
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
                      <span>{checkoutError}</span>
                    </div>
                  )}

                  <div className="space-y-4">
                    {/* Nama Lengkap */}
                    <div>
                      <label className="block text-[11px] font-black text-black uppercase mb-1.5 tracking-wide">
                        {t('checkout.full_name')}
                      </label>
                      <input
                        type="text"
                        required
                        placeholder={pick({
                          id: 'Nama Lengkap Anda',
                          en: 'Your Full Name',
                          zh: '您的姓名',
                          ms: 'Nama Penuh Anda',
                        })}
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        className="neo-input w-full px-4 py-3 text-sm rounded-xl text-black font-bold placeholder-neutral-400"
                      />
                    </div>

                    {/* Alamat Email + Toggle */}
                    <div>
                      <label className="block text-[11px] font-black text-black uppercase mb-2 tracking-wide">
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
                          className={`py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wide cursor-pointer flex items-center justify-center gap-1.5 ${
                            emailMode === 'use_mine'
                              ? 'bg-[#090D16] text-white border-2 border-black shadow-[3px_3px_0px_#DC2626] hover:-translate-x-0.5 hover:-translate-y-0.5'
                              : 'neo-btn-sm bg-white text-black hover:bg-neutral-50'
                          }`}
                        >
                          {pick({
                            id: 'PAKAI AKUN SAYA',
                            en: 'USE MY ACCOUNT',
                            zh: '使用我的邮箱',
                            ms: 'GUNA AKAUN SAYA',
                          })}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEmailMode('create_new');
                            setCheckoutError(null);
                          }}
                          className={`py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wide cursor-pointer flex items-center justify-center gap-1.5 ${
                            emailMode === 'create_new'
                              ? 'neo-btn-sm bg-[#DC2626] text-white'
                              : 'neo-btn-sm bg-white text-black hover:bg-neutral-50'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {pick({
                              id: 'BUAT AKUN BARU',
                              en: 'CREATE NEW ACCOUNT',
                              zh: '创建新账号',
                              ms: 'BUAT AKAUN BARU',
                            })}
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
                          className="neo-input w-full px-4 py-3 text-sm rounded-xl text-black font-bold placeholder-neutral-400"
                        />
                      ) : (
                        <div className="p-4 bg-[#FDF8EE] border-2 border-black rounded-xl shadow-[3px_3px_0px_#000] space-y-3">
                          <div className="flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                            <span className="text-[11px] font-black uppercase text-black tracking-wide">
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
                            <div className="flex items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-lg border-2 border-black">
                              <div className="min-w-0">
                                <span className="text-[9px] font-black uppercase text-neutral-500 block">
                                  Email
                                </span>
                                <span className="text-xs font-black text-black font-mono truncate block">
                                  {generatedAccount.email}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCopyField('email', generatedAccount.email)}
                                className="neo-btn-sm px-2.5 py-1 rounded-md bg-neutral-100 hover:bg-amber-100 text-[10px] font-black text-black flex items-center gap-1 shrink-0 cursor-pointer"
                              >
                                {copiedField === 'email' ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>Disalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 bg-white px-3.5 py-2.5 rounded-lg border-2 border-black">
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
                                onClick={() =>
                                  handleCopyField('password', generatedAccount.password)
                                }
                                className="neo-btn-sm px-2.5 py-1 rounded-md bg-neutral-100 hover:bg-amber-100 text-[10px] font-black text-black flex items-center gap-1 shrink-0 cursor-pointer"
                              >
                                {copiedField === 'password' ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>Disalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          <p className="text-[11px] font-bold text-amber-900">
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

                    {/* Nomor WhatsApp */}
                    <div>
                      <label className="block text-[11px] font-black text-black uppercase mb-1.5 tracking-wide">
                        {pick({
                          id: 'NOMOR WHATSAPP (OPSIONAL UNTUK NOTIFIKASI)',
                          en: 'WHATSAPP NUMBER (OPTIONAL FOR ALERTS)',
                          zh: 'WHATSAPP 号码（选填，用于即时通知）',
                          ms: 'NOMBOR WHATSAPP (PILIHAN UNTUK NOTIFIKASI)',
                        })}
                      </label>
                      <input
                        type="tel"
                        placeholder="08123456789"
                        value={customerWhatsApp}
                        onChange={(e) => setCustomerWhatsApp(e.target.value)}
                        className="neo-input w-full px-4 py-3 text-sm rounded-xl text-black font-bold placeholder-neutral-400"
                      />
                    </div>
                  </div>
                </section>

                {/* Card 2: PILIH METODE PEMBAYARAN */}
                <section className="neo-card rounded-2xl p-5 sm:p-7 neo-scroll-reveal-delay-1">
                  <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-black font-display mb-4">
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
                      className={`py-4 px-4 rounded-xl flex items-center justify-center cursor-pointer ${
                        !isUsdtSelected
                          ? 'neo-btn-red-shadow bg-[#FEF2F2] text-black'
                          : 'neo-btn bg-white text-black hover:bg-neutral-50'
                      }`}
                    >
                      <span className="text-sm font-black uppercase tracking-wide">QRIS</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('USDT_BEP20')}
                      className={`py-4 px-4 rounded-xl flex items-center justify-center cursor-pointer ${
                        isUsdtSelected
                          ? 'bg-emerald-50 border-2 border-emerald-700 shadow-[4px_4px_0px_#047857] text-black hover:-translate-x-0.5 hover:-translate-y-0.5'
                          : 'neo-btn bg-white text-black hover:bg-neutral-50'
                      }`}
                    >
                      <span className="text-sm font-black uppercase tracking-wide">
                        USDT (BEP20)
                      </span>
                    </button>
                  </div>
                </section>
              </div>

              {/* RIGHT COLUMN (~40%, STICKY): RINGKASAN PESANAN */}
              <aside className="lg:col-span-5 lg:sticky lg:top-24 neo-sticky-card">
                <section className="neo-card rounded-2xl p-5 sm:p-7 neo-scroll-reveal-delay-2">
                  <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-black font-display mb-4">
                    {pick({
                      id: 'RINGKASAN PESANAN',
                      en: 'ORDER SUMMARY',
                      zh: '订单摘要',
                      ms: 'RINGKASAN PESANAN',
                    })}
                  </h2>

                  <span className="text-[10px] font-black uppercase tracking-wider text-neutral-600 block mb-2.5">
                    {pick({
                      id: `PRODUK YANG DIPILIH (${items.length} ITEM):`,
                      en: `SELECTED PRODUCTS (${items.length} ITEMS):`,
                      zh: `已选商品 (${items.length} 件):`,
                      ms: `PRODUK YANG DIPILIH (${items.length} ITEM):`,
                    })}
                  </span>

                  {/* Product Items List */}
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 mb-5">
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
                          className="neo-card-sm rounded-xl p-3 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <BrandLogo
                              brand={item.product.brand}
                              size="sm"
                              imageUrl={catalogProduct.imageUrl}
                              alt={locProd.name}
                            />
                            <div className="min-w-0">
                              <h3 className="font-black text-black text-xs sm:text-sm uppercase font-display truncate">
                                {locProd.name}
                              </h3>
                              <span className="text-[11px] text-neutral-600 font-bold block">
                                Qty: {item.quantity} •{' '}
                                {item.product.selectedTier?.label || locProd.durationBadge}
                              </span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-black text-[#DC2626] text-xs sm:text-sm font-mono block">
                              {formatPriceByLanguage(itemBaseIdr * item.quantity, language)}
                            </span>
                            {item.quantity > 1 && (
                              <span className="text-[10px] text-neutral-500 block font-mono">
                                ({formatPriceByLanguage(itemBaseIdr, language)} / item)
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Price Breakdown */}
                  <div className="space-y-2.5 text-xs sm:text-sm pt-3 border-t border-neutral-200">
                    <div className="flex items-center justify-between text-neutral-700 font-bold">
                      <span>
                        {pick({
                          id: `Subtotal (${items.length} item):`,
                          en: `Subtotal (${items.length} items):`,
                          zh: `商品小计 (${items.length} 件):`,
                          ms: `Subjumlah (${items.length} item):`,
                        })}
                      </span>
                      <span className="font-black text-black font-mono">
                        {isUsdtSelected
                          ? formatUsdt(previewTotalUsdt)
                          : formatPriceByLanguage(baseTotalIdr, language)}
                      </span>
                    </div>

                    {isUsdtSelected ? (
                      <div className="flex items-center justify-between text-neutral-700 font-bold">
                        <span>
                          {pick({
                            id: 'Jaringan & Biaya Layanan:',
                            en: 'Network & Service Fee:',
                            zh: '网络与服务费:',
                            ms: 'Rangkaian & Caj:',
                          })}
                        </span>
                        <span className="font-black text-emerald-700 font-mono text-xs">
                          BEP20 • Gratis (0 USDT)
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-neutral-700 font-bold">
                        <span className="flex items-center gap-1.5">
                          <span>
                            {pick({
                              id: 'Biaya Layanan:',
                              en: 'Service Fee:',
                              zh: '服务费:',
                              ms: 'Caj Perkhidmatan:',
                            })}
                          </span>
                          <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-600 px-1.5 py-0.5 rounded font-mono font-black">
                            +{uniqueCode}
                          </span>
                        </span>
                        <span className="font-black text-amber-900 font-mono">
                          +{formatPriceByLanguage(uniqueCode, language)}
                        </span>
                      </div>
                    )}

                    {!isUsdtSelected && language !== 'id' && (
                      <div className="flex items-center justify-between text-neutral-700 font-bold">
                        <span>Total dalam Rupiah (QRIS):</span>
                        <span className="font-black text-black font-mono">
                          {formatIdr(previewFinalTotalIdr)}
                        </span>
                      </div>
                    )}

                    {/* Total Row */}
                    <div className="flex items-baseline justify-between pt-3.5 mt-2 border-t-2 border-black">
                      <span className="text-sm sm:text-base font-black text-black">
                        {pick({
                          id: 'Total Pembayaran:',
                          en: 'Total Payment:',
                          zh: '应付总金额:',
                          ms: 'Jumlah Bayaran:',
                        })}
                      </span>
                      <div className="text-right">
                        <span
                          className={`text-xl sm:text-2xl font-black font-mono block ${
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

                  {/* Primary CTA Button */}
                  <button
                    type="submit"
                    disabled={isLoadingCheckout}
                    className={`neo-btn w-full mt-5 py-3.5 sm:py-4 rounded-xl text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                      isUsdtSelected
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-[#DC2626] hover:bg-[#B91C1C]'
                    }`}
                  >
                    {isLoadingCheckout ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>
                          {isUsdtSelected
                            ? pick({
                                id: 'MENYIAPKAN WALLET USDT (BEP20)...',
                                en: 'PREPARING USDT (BEP20) WALLET...',
                                zh: '正在准备 USDT (BEP20) 钱包...',
                                ms: 'MENYEDIAKAN DOMPET USDT (BEP20)...',
                              })
                            : pick({
                                id: 'MEMBUAT DYNAMIC QRIS...',
                                en: 'GENERATING DYNAMIC QRIS...',
                                zh: '正在生成动态 QRIS...',
                                ms: 'MENJANA DYNAMIC QRIS...',
                              })}
                        </span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-yellow-300" />
                        <span>
                          {isUsdtSelected
                            ? pick({
                                id: 'LANJUT KE BAYAR USDT (BEP20)',
                                en: 'PROCEED TO PAY USDT (BEP20)',
                                zh: '前往使用 USDT (BEP20) 付款',
                                ms: 'TERUSKAN KE BAYARAN USDT (BEP20)',
                              })
                            : pick({
                                id: 'LANJUT KE BAYAR DYNAMIC QRIS',
                                en: 'PROCEED TO PAY DYNAMIC QRIS',
                                zh: '前往扫描 QRIS 支付',
                                ms: 'TERUSKAN KE BAYARAN DYNAMIC QRIS',
                              })}
                        </span>
                      </>
                    )}
                  </button>

                  <p className="text-center text-[11px] font-bold text-neutral-500 mt-3">
                    ✓{' '}
                    {pick({
                      id: 'Pembayaran diproses aman & instan',
                      en: 'Secure & instant payment processing',
                      zh: '安全即时处理付款',
                      ms: 'Pembayaran diproses dengan selamat & pantas',
                    })}
                  </p>
                </section>
              </aside>
            </form>
          </div>
        )}

        {/* ========================================================
            HALAMAN 2: PEMBAYARAN QRIS/USDT & UPLOAD BUKTI (1 LAYAR)
           ======================================================== */}
        {step === 'payment' && activeOrder && (
          <div
            key="step-payment"
            className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 space-y-6 checkout-step-animate"
          >
            {/* FULL-WIDTH TOP BANNER */}
            <div className="neo-card rounded-2xl px-5 sm:px-7 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 neo-scroll-reveal">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm sm:text-base font-black text-black font-mono uppercase">
                  ORDER ID: #{activeOrder.orderNumber}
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
                    className="neo-btn-sm px-3 py-1 rounded-lg bg-[#DC2626] text-white text-[10px] font-black uppercase cursor-pointer"
                  >
                    Waktu Habis • Buat Ulang
                  </button>
                )}
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-xs sm:text-sm font-black uppercase text-neutral-600">
                  TOTAL TAGIHAN:
                </span>
                <span
                  className={`text-lg sm:text-xl font-black font-mono ${
                    activeOrder.paymentMethodCode === 'USDT_BEP20'
                      ? 'text-emerald-700'
                      : 'text-[#DC2626]'
                  }`}
                >
                  {activeOrder.paymentMethodCode === 'USDT_BEP20' && activeOrder.totalUsdt
                    ? formatUsdt(activeOrder.totalUsdt)
                    : formatIdr(activeOrder.finalTotalIdr)}
                </span>
              </div>
            </div>

            {/* 2-COLUMN 50/50 GRID: LEFT QRIS/USDT | RIGHT UPLOAD + HELP */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-start">
              {/* LEFT COLUMN: QRIS OR USDT CARD */}
              {activeOrder.paymentMethodCode === 'USDT_BEP20' ? (
                <section className="neo-card rounded-2xl p-5 sm:p-7 flex flex-col items-center text-center neo-scroll-reveal-delay-1">
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <span className="bg-amber-400 text-black text-[11px] font-black px-3 py-1 rounded-md border-2 border-black shadow-[2px_2px_0px_#000]">
                      BNB SMART CHAIN
                    </span>
                    <span className="bg-emerald-600 text-white text-[11px] font-black px-3 py-1 rounded-md border-2 border-black shadow-[2px_2px_0px_#000]">
                      USDT (BEP20)
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-black font-display mb-4">
                    TOKO KELONTONG • CRYPTO WALLET
                  </h2>

                  <div className="bg-white p-4 rounded-2xl border-2 border-black shadow-[4px_4px_0px_#000] max-w-[270px] w-full flex flex-col items-center">
                    <img
                      src="/foto/usdt-bep20.png"
                      alt="QR Wallet USDT (BEP20)"
                      className="w-full h-auto max-w-[220px] aspect-square object-contain rounded-lg"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadQrImage}
                    className="neo-btn-sm mt-4 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F5F3EE] text-black text-xs font-black uppercase tracking-wide flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>SIMPAN / DOWNLOAD QR</span>
                  </button>

                  <div className="w-full mt-4 px-3 py-2 bg-amber-100 border-2 border-black rounded-xl text-[11px] font-black text-amber-950">
                    ⚠️ Wajib kirim lewat jaringan: {USDT_BEP20_NETWORK}
                  </div>

                  {/* Wallet Address Box */}
                  <div className="w-full mt-3 bg-[#F5F2EA] border-2 border-black rounded-xl p-3.5 text-left">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-black uppercase text-neutral-600">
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
                        className="neo-btn-sm px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-[10px] font-black uppercase text-black flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === 'wallet' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>DISALIN</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>SALIN</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="bg-white px-3 py-2 rounded-lg border-2 border-black font-mono text-xs font-black text-black break-all allow-select">
                      {activeOrder.cryptoWalletAddress || USDT_BEP20_WALLET_ADDRESS}
                    </div>
                  </div>

                  {/* Exact USDT Amount Box */}
                  <div className="w-full mt-3 bg-[#F5F2EA] border-2 border-black rounded-xl p-4 flex items-center justify-between gap-3 text-left">
                    <div>
                      <span className="text-[10px] font-black uppercase text-neutral-600 block">
                        JUMLAH NOMINAL TEPAT YANG HARUS DIBAYAR:
                      </span>
                      <span className="text-2xl sm:text-3xl font-black text-emerald-700 font-mono block mt-0.5">
                        {formatUsdt(activeOrder.totalUsdt || 0)}
                      </span>
                      <span className="text-[11px] font-bold text-neutral-600 font-mono">
                        ≈ {formatIdr(activeOrder.finalTotalIdr)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyField(
                          'usdt_amount',
                          Number(activeOrder.totalUsdt || 0).toFixed(2)
                        )
                      }
                      className="neo-btn-sm px-3.5 py-2 rounded-lg bg-white hover:bg-amber-100 text-xs font-black uppercase text-black flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedField === 'usdt_amount' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>DISALIN</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>SALIN</span>
                        </>
                      )}
                    </button>
                  </div>
                </section>
              ) : (
                /* QRIS CARD */
                <section className="neo-card rounded-2xl p-5 sm:p-7 flex flex-col items-center text-center neo-scroll-reveal-delay-1">
                  {/* Top Badges: ALIPAY+ & QRIS */}
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <span className="bg-[#1677FF] text-white text-[11px] font-black px-3 py-1 rounded-md border-2 border-black shadow-[2px_2px_0px_#000] tracking-wide">
                      ALIPAY+
                    </span>
                    <span className="bg-[#DC2626] text-white text-[11px] font-black px-3 py-1 rounded-md border-2 border-black shadow-[2px_2px_0px_#000] tracking-wide">
                      QRIS
                    </span>
                  </div>

                  {/* Merchant Name */}
                  <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-black font-display mb-4">
                    TOKO KELONTONG
                  </h2>

                  {/* Large QR Code inside thick black frame */}
                  <div
                    ref={qrContainerRef}
                    className="bg-white p-4 sm:p-5 rounded-2xl border-2 border-black shadow-[4px_4px_0px_#000] max-w-[290px] w-full flex flex-col items-center"
                  >
                    {qrisPayload ? (
                      <QRCodeSVG
                        value={qrisPayload}
                        size={250}
                        level="M"
                        includeMargin={false}
                        className="w-full h-auto max-w-[244px] aspect-square rounded-md"
                      />
                    ) : (
                      <img
                        src="/foto/qris.png"
                        alt="QRIS Toko Kelontong"
                        className="w-full h-auto object-contain rounded-lg"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/qris.png';
                        }}
                      />
                    )}
                  </div>

                  {/* Functional Download QRIS Button */}
                  <button
                    type="button"
                    onClick={handleDownloadQrImage}
                    className="neo-btn-sm mt-4 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F5F3EE] text-black text-xs font-black uppercase tracking-wide flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>SIMPAN / DOWNLOAD QRIS</span>
                  </button>

                  {/* Cream Exact Amount Box + Copy Button */}
                  <div className="w-full mt-5 bg-[#F5F2EA] border-2 border-black rounded-xl p-4 flex items-center justify-between gap-3 text-left">
                    <div className="min-w-0">
                      <span className="text-[10px] font-black uppercase tracking-wider text-neutral-600 block">
                        JUMLAH NOMINAL TEPAT YANG HARUS DIBAYAR:
                      </span>
                      <span className="text-2xl sm:text-3xl font-black text-[#DC2626] font-mono block mt-0.5">
                        {formatIdr(activeOrder.finalTotalIdr)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyField('idr_amount', String(activeOrder.finalTotalIdr))
                      }
                      className="neo-btn-sm px-3.5 py-2 rounded-lg bg-white hover:bg-amber-100 text-xs font-black uppercase text-black flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      {copiedField === 'idr_amount' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>DISALIN</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>SALIN</span>
                        </>
                      )}
                    </button>
                  </div>
                </section>
              )}

              {/* RIGHT COLUMN: 2 STACKED CARDS (UPLOAD PEMBAYARAN + BANTUAN & KONFIRMASI) */}
              <div className="space-y-6">
                {/* Card 1: UPLOAD PEMBAYARAN */}
                <section className="neo-card rounded-2xl p-5 sm:p-7 space-y-5 neo-scroll-reveal-delay-1">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-white border-2 border-black shadow-[2px_2px_0px_#000] text-black flex items-center justify-center shrink-0">
                      <UploadCloud className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <h2 className="text-base sm:text-lg font-black uppercase tracking-tight text-black font-display">
                      {pick({
                        id: 'UPLOAD PEMBAYARAN',
                        en: 'UPLOAD PAYMENT PROOF',
                        zh: '上传付款凭证',
                        ms: 'MUAT NAIK PEMBAYARAN',
                      })}
                    </h2>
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
                    <div className="p-4 bg-[#F5F3EE] rounded-xl border-2 border-black shadow-[3px_3px_0px_#000] flex items-center gap-4">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-white border-2 border-black shrink-0 flex items-center justify-center">
                        <img
                          src={proofImage}
                          alt="Bukti Transfer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-black uppercase">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Bukti Siap Diverifikasi</span>
                        </div>
                        <p className="text-xs text-neutral-600 truncate font-mono font-bold">
                          {proofFileName || 'bukti_transfer.png'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setProofImage('');
                            setProofFileName('');
                            if (proofFileInputRef.current) proofFileInputRef.current.value = '';
                          }}
                          className="inline-flex items-center gap-1 text-[11px] text-[#DC2626] font-black uppercase tracking-wider cursor-pointer pt-1"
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
                      className={`p-6 sm:p-8 rounded-xl border-2 border-dashed text-center cursor-pointer flex flex-col items-center justify-center gap-3 transition-all duration-500 ${
                        isDraggingProof
                          ? 'border-[#DC2626] bg-red-50 shadow-[4px_4px_0px_#DC2626]'
                          : 'border-black bg-white hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-white border-2 border-black shadow-[2px_2px_0px_#000] text-black flex items-center justify-center">
                        <FileImage className="w-5 h-5 stroke-[2.2]" />
                      </div>
                      <div className="space-y-1">
                        <span className="text-xs sm:text-sm font-black uppercase text-black block">
                          KLIK ATAU TARIK FOTO BUKTI TRANSFER KE SINI
                        </span>
                        <span className="text-[11px] text-neutral-500 font-medium block">
                          Semua foto bisa diupload (Maks. 5MB) atau seret ke sini
                        </span>
                      </div>
                      <span className="neo-btn-sm mt-1 px-4 py-2 bg-[#090D16] text-white rounded-lg text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                        <Upload className="w-3.5 h-3.5" />
                        <span>UNGGAH BUKTI / STRUK</span>
                      </span>
                    </div>
                  )}

                  {proofError && (
                    <div className="p-3 bg-rose-100 border-2 border-[#DC2626] rounded-xl flex items-center gap-2 text-xs text-rose-950 font-bold shadow-[2px_2px_0px_#DC2626]">
                      <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
                      <span>{proofError}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    id="btn-confirm-payment"
                    onClick={handleConfirmPayment}
                    disabled={isVerifyingPayment}
                    className="neo-btn w-full py-3.5 sm:py-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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

                {/* Card 2: Bantuan & Konfirmasi (Light Blue Accent) */}
                <section className="neo-card rounded-2xl p-4 sm:p-5 bg-[#EFF6FF] flex items-center justify-between gap-4 neo-scroll-reveal-delay-2">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-[#229ED9] border-2 border-black shadow-[3px_3px_0px_#000] text-white flex items-center justify-center shrink-0">
                      <Send className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black text-black font-display truncate">
                        Bantuan &amp; Konfirmasi
                      </h3>
                      <p className="text-xs font-bold text-neutral-600 truncate">
                        Telegram: @buybitsofficial
                      </p>
                    </div>
                  </div>

                  <a
                    href="https://t.me/buybitsofficial"
                    target="_blank"
                    rel="noreferrer"
                    className="neo-btn-sm px-4 py-2.5 rounded-xl bg-[#229ED9] hover:bg-[#1a8bc2] text-white text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span>CHAT</span>
                    <ExternalLink className="w-3.5 h-3.5 stroke-[2.5]" />
                  </a>
                </section>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            HALAMAN 3: SELESAI (PEMBAYARAN BERHASIL)
           ======================================================== */}
        {step === 'success' && completedOrder && (
          <div
            key="step-success"
            className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10 checkout-step-animate"
          >
            <section className="neo-card rounded-2xl p-6 sm:p-10 neo-scroll-reveal">
              {/* SUCCESS HEADER */}
              <div className="text-center flex flex-col items-center">
                <div className="relative inline-flex items-center justify-center mb-4">
                  <Sparkles className="w-5 h-5 text-black absolute -left-8 top-4 stroke-[2]" />
                  <Sparkles className="w-4 h-4 text-black absolute -right-7 -top-1 stroke-[2]" />
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#DC2626] border-[3px] border-black shadow-[4px_4px_0px_#000] flex items-center justify-center">
                    <Check className="w-9 h-9 sm:w-11 sm:h-11 text-[#4ADE80] stroke-[3.5]" />
                  </div>
                </div>

                <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight text-black font-display">
                  PEMBAYARAN BERHASIL!
                </h1>

                <p className="text-xs sm:text-sm text-neutral-600 font-medium mt-1.5">
                  Terima kasih! Pesanan Anda telah selesai diproses.
                </p>

                <div className="mt-4 inline-flex items-center px-4 py-1.5 rounded-full bg-[#F5F3EE] border-2 border-black shadow-[2px_2px_0px_#000] text-[11px] font-black uppercase tracking-wider text-black">
                  STATUS: LUNAS &amp; SELESAI
                </div>
              </div>

              {/* INNER 2-COLUMN GRID */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 mt-8">
                {/* LEFT BOX: DETAIL PRODUK & KREDENSIAL */}
                <div className="neo-card-sm rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <h2 className="text-xs font-black uppercase tracking-wider text-black font-display mb-3">
                      DETAIL PRODUK &amp; KREDENSIAL
                    </h2>

                    <div className="space-y-2.5">
                      {completedOrder.items.map((item, idx) => {
                        const catalogProduct =
                          FLASH_SALE_PRODUCTS.find((p) => p.id === item.product.id) ||
                          ALL_PRODUCTS.find((p) => p.id === item.product.id) ||
                          item.product;
                        const locProd = localizeProduct(catalogProduct, language);
                        const duration =
                          item.product.selectedTier?.label || locProd.durationBadge;
                        const itemTotalIdr =
                          (item.finalPriceIdr ??
                            item.product.selectedTier?.price ??
                            item.product.priceIdr ??
                            0) * item.quantity;

                        return (
                          <div
                            key={idx}
                            className="bg-white border-2 border-black rounded-xl p-3 shadow-[3px_3px_0px_#000] flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-[#F5F3EE] border-2 border-black flex items-center justify-center shrink-0">
                                <Star className="w-4 h-4 text-black" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-black uppercase text-black font-display truncate">
                                  {locProd.name}
                                </div>
                                <div className="text-[10px] font-bold text-neutral-500">
                                  {item.quantity} ITEM • Durasi: {duration}
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-black text-black font-mono shrink-0">
                              {formatIdr(itemTotalIdr)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Credential Delivery Cream Box */}
                  <div className="bg-[#FDF8EE] border-2 border-[#E7DEC9] rounded-xl p-3.5 space-y-2">
                    <span className="text-[10px] font-black uppercase tracking-wide text-black block">
                      KREDENSIAL / DETAIL AKUN TELAH DIKIRIM KE:
                    </span>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-black">
                      <span className="inline-flex items-center gap-1.5 font-mono break-all">
                        <Mail className="w-3.5 h-3.5 text-neutral-700 shrink-0" />
                        <span>{completedOrder.customerEmail}</span>
                      </span>
                      {completedOrder.customerWhatsApp && (
                        <span className="inline-flex items-center gap-1.5 font-mono">
                          <Phone className="w-3.5 h-3.5 text-neutral-700 shrink-0" />
                          <span>{completedOrder.customerWhatsApp}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-neutral-600">
                      ✓ Silakan cek kotak masuk / folder spam email Anda untuk detail login akun.
                    </p>
                  </div>
                </div>

                {/* RIGHT BOX: RINGKASAN TRANSAKSI + LUNAS/PAID STAMP */}
                <div className="neo-card-sm rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
                  {/* Tilted Red Stamp LUNAS / PAID */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute right-6 top-1/2 -translate-y-1/2 -rotate-12 border-[3px] border-[#DC2626] bg-white/90 text-[#DC2626] px-3.5 py-1 rounded-lg text-sm sm:text-base font-black uppercase tracking-wider shadow-[2px_2px_0px_rgba(220,38,38,0.2)] z-10"
                  >
                    LUNAS / PAID
                  </div>

                  <div>
                    <h2 className="text-xs font-black uppercase tracking-wider text-black font-display mb-3.5">
                      RINGKASAN TRANSAKSI
                    </h2>

                    <div className="space-y-2.5 text-xs relative z-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-neutral-600 font-bold">No. Invoice:</span>
                        <span className="font-black text-black font-mono text-right">
                          {formatInvoiceCode(completedOrder)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-neutral-600 font-bold">Metode Pembayaran:</span>
                        <span className="font-black text-black text-right">
                          {completedOrder.paymentMethodCode === 'USDT_BEP20'
                            ? 'USDT (BEP20)'
                            : 'QRIS (Dynamic)'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-neutral-600 font-bold">Waktu Pembayaran:</span>
                        <span className="font-black text-black text-right">
                          {formatPaymentDateTime(completedOrder)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-neutral-600 font-bold">Biaya Layanan:</span>
                        <span className="font-black text-black font-mono text-right">
                          {completedOrder.paymentMethodCode === 'USDT_BEP20'
                            ? 'Gratis (0 USDT)'
                            : formatIdr(completedOrder.uniqueCode || 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between pt-3.5 mt-4 border-t-2 border-black relative z-0">
                    <span className="text-sm font-black text-black">Total Pembayaran:</span>
                    <span className="text-lg sm:text-xl font-black text-[#DC2626] font-mono">
                      {completedOrder.paymentMethodCode === 'USDT_BEP20' &&
                      completedOrder.totalUsdt
                        ? formatUsdt(completedOrder.totalUsdt)
                        : formatIdr(completedOrder.finalTotalIdr)}
                    </span>
                  </div>
                </div>
              </div>

              {/* BOTTOM ACTIONS */}
              <div className="mt-8 flex flex-col items-center gap-3 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={onBackToCatalog}
                  className="neo-btn w-full py-3.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Home className="w-4 h-4 stroke-[2.5]" />
                  <span>KEMBALI KE BERANDA KATALOG</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadInvoiceReceipt}
                  className="neo-btn w-full py-3.5 rounded-xl bg-white hover:bg-[#F5F3EE] text-black text-xs sm:text-sm font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 stroke-[2.5]" />
                  <span>DOWNLOAD STRUK / INVOICE</span>
                </button>

                <a
                  href="https://t.me/buybitsofficial"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-neutral-600 hover:text-black transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Butuh bantuan? Chat Telegram @buybitsofficial</span>
                </a>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
