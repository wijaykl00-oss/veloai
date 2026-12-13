import {
  Order,
  CartItem,
  DigitalCredential,
  PaymentMethodCode,
  CustomerNotification,
  USDT_BEP20_WALLET_ADDRESS,
  USDT_BEP20_NETWORK,
} from '../types';
import { findCatalogProduct, convertUsdToIdr, convertIdrToUsd, getFlashSaleCycleInfo } from '../data/products';
import { getActiveExchangeRate, convertIdrToUsdt } from './currencyService';
import { generateDynamicQRIS } from './qrisEngine';
import { calculateResellerPriceIdr } from '../utils/resellerPricing';
import { getUserAuthHeadersAsync } from './authService';

const STORAGE_KEY_ORDERS = 'buybits_orders_v1';
const STORAGE_KEY_CHECKOUT_DRAFT = 'buybits_active_checkout_v1';
const STORAGE_KEY_CHECKOUT_OPEN = 'buybits_checkout_open_v1';
const STORAGE_KEY_NOTIFICATIONS = 'buybits_customer_notifications_v1';

export interface PendingCheckoutDraft {
  cartSignature: string;
  step: 'form' | 'payment' | 'upload';
  customerName: string;
  customerEmail: string;
  emailMode: 'use_mine' | 'create_new';
  customerWhatsApp: string;
  paymentMethod: PaymentMethodCode;
  uniqueCode: number;
  activeOrder: Order | null;
  qrisPayload: string;
  updatedAt: number;
}

export function computeCartSignature(items: CartItem[]): string {
  return [...items]
    .map((it) => {
      const tier = it.product.selectedTier?.label || it.selectedTier?.label || '';
      return `${it.product.id}:${tier}:${it.quantity}`;
    })
    .sort()
    .join('|');
}

export function getRemainingSecondsFromIso(expiresAt?: string, fallbackSeconds = 900): number {
  if (!expiresAt) return fallbackSeconds;
  const target = Date.parse(expiresAt);
  if (Number.isNaN(target)) return fallbackSeconds;
  return Math.max(0, Math.floor((target - Date.now()) / 1000));
}

export function getPendingCheckoutDraft(): PendingCheckoutDraft | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CHECKOUT_DRAFT);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingCheckoutDraft;
    if (!parsed || typeof parsed !== 'object') return null;

    // Discard stale drafts older than 24 hours or already paid orders
    if (Date.now() - (parsed.updatedAt || 0) > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(STORAGE_KEY_CHECKOUT_DRAFT);
      return null;
    }
    if (
      parsed.activeOrder &&
      (parsed.activeOrder.status === 'PAID' || parsed.activeOrder.status === 'FULFILLED')
    ) {
      localStorage.removeItem(STORAGE_KEY_CHECKOUT_DRAFT);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function savePendingCheckoutDraft(draft: PendingCheckoutDraft): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_CHECKOUT_DRAFT, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPendingCheckoutDraft(): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY_CHECKOUT_DRAFT);
    localStorage.removeItem(STORAGE_KEY_CHECKOUT_OPEN);
  } catch {
    // Ignore storage errors
  }
}

export function setCheckoutModalOpenFlag(isOpen: boolean): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    if (isOpen) {
      localStorage.setItem(STORAGE_KEY_CHECKOUT_OPEN, '1');
    } else {
      localStorage.removeItem(STORAGE_KEY_CHECKOUT_OPEN);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getCheckoutModalOpenFlag(): boolean {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(STORAGE_KEY_CHECKOUT_OPEN) === '1';
  } catch {
    return false;
  }
}

export function getStoredOrders(): Order[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ORDERS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredOrders(orders: Order[]) {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
  } catch (err) {
    console.error('Failed to save orders to localStorage:', err);
  }
}

export function createCheckoutOrder(params: {
  customerName: string;
  customerEmail: string;
  customerWhatsApp?: string;
  items: CartItem[];
  uniqueCode?: number;
  paymentMethodCode?: PaymentMethodCode;
  customerCode?: string;
  isApprovedReseller?: boolean;
  skipBackgroundSync?: boolean;
}): { order: Order; qrisPayload: string; finalTotalIdr: number; totalUsdt?: number } {
  const {
    customerName,
    customerEmail,
    customerWhatsApp,
    items,
    uniqueCode: customUniqueCode,
    paymentMethodCode = 'QRIS',
    customerCode,
    isApprovedReseller = false,
    skipBackgroundSync = false,
  } = params;

  // Calculate prices strictly from catalog with IDR as single source of truth
  const cycle = getFlashSaleCycleInfo();
  let baseTotalIdr = 0;
  let resellerDiscountTotalIdr = 0;
  let anyResellerApplied = false;
  const validatedItems: CartItem[] = [];

  for (const item of items) {
    const prod = findCatalogProduct(item.product.id) || item.product;
    const isFlashSale = prod.inFlashSaleBatch === cycle.currentBatch;
    const activeTier = item.product.selectedTier || item.selectedTier;
    const tierPrice = activeTier?.price;
    const normalPriceIdr = tierPrice ?? prod.priceIdr ?? convertUsdToIdr(item.finalPriceUsd);
    const pricing = calculateResellerPriceIdr(normalPriceIdr, isApprovedReseller);
    const finalPriceIdr = pricing.finalPriceIdr;
    const finalPriceUsd = convertIdrToUsd(finalPriceIdr);

    if (pricing.isResellerDiscountApplied) {
      anyResellerApplied = true;
      resellerDiscountTotalIdr += pricing.discountAmountIdr * item.quantity;
    }

    baseTotalIdr += finalPriceIdr * item.quantity;
    validatedItems.push({
      product: activeTier ? { ...prod, selectedTier: activeTier } : prod,
      quantity: item.quantity,
      isFlashSale,
      finalPriceUsd,
      finalPriceIdr,
      originalUnitIdr: normalPriceIdr,
      resellerDiscountApplied: pricing.isResellerDiscountApplied,
      resellerDiscountPercent: pricing.discountPercent,
      selectedTier: activeTier,
    });
  }

  const currentRate = getActiveExchangeRate();
  const isUsdt = paymentMethodCode === 'USDT_BEP20';

  // For QRIS IDR: add 3-digit unique code; for USDT BEP20: exact converted USDT amount without IDR fee
  const uniqueCode = isUsdt
    ? 0
    : customUniqueCode && customUniqueCode >= 100 && customUniqueCode <= 999
    ? customUniqueCode
    : Math.floor(100 + Math.random() * 900);

  const finalTotalIdr = isUsdt
    ? Math.round(baseTotalIdr)
    : Math.floor(baseTotalIdr / 1000) * 1000 + uniqueCode;
  const calculatedTotalUsd = convertIdrToUsd(finalTotalIdr);
  const totalUsdt = isUsdt ? convertIdrToUsdt(baseTotalIdr) : undefined;

  const timestamp = Date.now();
  const orderId = `ord-${timestamp}-${Math.random().toString(36).substring(2, 6)}`;
  const orderNumber = `AIS-${timestamp.toString().slice(-6)}`;
  const expiresAt = new Date(timestamp + 15 * 60 * 1000).toISOString();

  const qrisPayload = isUsdt
    ? ''
    : generateDynamicQRIS({
        amount: finalTotalIdr,
        orderId: orderNumber,
        merchantName: 'BUYBITS OFFICIAL',
      });

  const newOrder: Order = {
    id: orderId,
    orderNumber,
    createdAtIso: new Date(timestamp).toISOString(),
    createdAt: new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    customerName: customerName.trim() || 'Pelanggan Buybits',
    customerEmail: customerEmail.trim().toLowerCase(),
    customerWhatsApp: customerWhatsApp?.trim(),
    customerCode: customerCode?.trim() || undefined,
    resellerApplied: anyResellerApplied,
    resellerDiscountTotalIdr: anyResellerApplied ? resellerDiscountTotalIdr : 0,
    items: validatedItems,
    totalUsd: calculatedTotalUsd,
    totalIdr: baseTotalIdr,
    exchangeRate: currentRate,
    uniqueCode,
    finalTotalIdr,
    paymentMethod: isUsdt ? 'USDT (BEP20)' : 'Dynamic QRIS Realtime',
    paymentMethodCode,
    paymentCurrency: isUsdt ? 'USDT' : 'IDR',
    totalUsdt,
    cryptoWalletAddress: isUsdt ? USDT_BEP20_WALLET_ADDRESS : undefined,
    cryptoNetwork: isUsdt ? USDT_BEP20_NETWORK : undefined,
    status: 'PENDING',
    qrisPayload: qrisPayload || undefined,
    expiresAt,
  };

  const existing = getStoredOrders();
  existing.unshift(newOrder);
  saveStoredOrders(existing);

  // Sync to server immediately unless caller awaits syncOrderToServer explicitly
  if (!skipBackgroundSync) {
    void syncOrderToServer(newOrder).catch(() => {});
  }

  return { order: newOrder, qrisPayload, finalTotalIdr, totalUsdt };
}

export async function syncOrderToServer(order: Order): Promise<Order> {
  try {
    const authHeaders = await getUserAuthHeadersAsync();
    const res = await fetch('/api/orders/checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      credentials: 'include',
      body: JSON.stringify({
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerWhatsApp: order.customerWhatsApp,
        customerCode: order.customerCode,
        items: order.items,
        uniqueCode: order.uniqueCode,
        paymentMethodCode: order.paymentMethodCode || 'QRIS',
      }),
    });

    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.success && data?.order) {
        saveOrderToLocalStore(data.order);
        return data.order as Order;
      }
    }
  } catch {
    // Graceful offline fallback; local store keeps order for snapshot sync during proof upload
  }
  return order;
}

export function fulfillOrder(orderId: string): Order | null {
  const orders = getStoredOrders();
  const order = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  if (!order) return null;

  const now = new Date().toISOString();
  const credentials: DigitalCredential[] = [];

  // Generate separate credential per item and quantity
  for (const item of order.items) {
    for (let q = 0; q < item.quantity; q++) {
      const isApiKey = item.product.category === 'API';
      const randCode = Math.random().toString(36).substring(2, 7).toUpperCase();
      const duration = item.product.durationBadge || '1 Bulan';
      const expiresAt = duration.toLowerCase().includes('year') || duration.toLowerCase().includes('tahun')
        ? '365 Hari dari sekarang'
        : duration.toLowerCase().includes('3 month')
        ? '90 Hari dari sekarang'
        : '30 Hari dari sekarang';

      const serviceName = item.quantity > 1 ? `${item.product.name} (Akun #${q + 1})` : item.product.name;

      if (isApiKey) {
        credentials.push({
          serviceName,
          productId: item.product.id,
          licenseKey: `sk-proj-${item.product.brand}-${randCode}${Date.now().toString().slice(-6)}`,
          loginUrl: 'https://platform.openai.com/api-keys',
          instructions: 'Salin API Key di atas dan masukkan ke Authorization Bearer header aplikasi Anda.',
          expiresAt,
        });
      } else {
        const loginUrl =
          item.product.brand === 'claude'
            ? 'https://claude.ai/login'
            : item.product.brand === 'chatgpt'
            ? 'https://chatgpt.com/auth/login'
            : item.product.brand === 'cursor'
            ? 'https://cursor.com/login'
            : item.product.brand === 'google'
            ? 'https://gemini.google.com/app'
            : item.product.brand === 'leonardo'
            ? 'https://app.leonardo.ai'
            : item.product.brand === 'deepseek'
            ? 'https://chat.deepseek.com'
            : 'https://kiro.ai/login';

        credentials.push({
          serviceName,
          productId: item.product.id,
          accountEmail: `user.${item.product.brand}.${randCode.toLowerCase()}@buybitsofficial.id`,
          accountPassword: `Pass#${randCode}!2026`,
          loginUrl,
          instructions: 'Akun 100% Private & Legal. Anda dapat langsung login dan mengganti password sendiri.',
          expiresAt,
        });
      }
    }
  }

  order.status = 'FULFILLED';
  order.paidAt = now;
  order.fulfilledAt = now;
  order.transactionId = `tx_qris_${Date.now()}`;
  order.credentials = credentials;

  saveStoredOrders(orders);

  // Sync to server in background
  fetch('/api/admin/simulate-webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: order.id, action: 'PAY_AND_FULFILL' }),
  }).catch(() => {});

  return order;
}

export const MAX_PROOF_UPLOAD_BYTES = 5 * 1024 * 1024;
export const PROOF_FILE_INPUT_ACCEPT = 'image/*';

/**
 * Downsizes large smartphone camera photos (> ~1.8 MB base64) on the client so
 * JSON upload payloads comfortably fit under Vercel's 4.5 MB serverless body limit
 * without hurting receipt readability.
 */
async function compressProofImageIfNeeded(dataUrl: string): Promise<string> {
  if (
    typeof document === 'undefined' ||
    typeof Image === 'undefined' ||
    !dataUrl ||
    dataUrl.length <= 2_400_000
  ) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const MAX_DIM = 1600;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          const ratio = Math.min(MAX_DIM / width, MAX_DIM / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.85);
        resolve(
          compressed.startsWith('data:image/') && compressed.length < dataUrl.length
            ? compressed
            : dataUrl
        );
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Shared client-side check before reading/uploading a payment proof photo.
 * Accepts any photo/image file up to 5 MB; rejects non-images and SVGs.
 */
export function validateProofImageFileClient(
  file: File
): { valid: boolean; reason?: 'SVG_NOT_ALLOWED' | 'NOT_IMAGE' | 'TOO_LARGE' } {
  const mime = (file.type || '').toLowerCase();
  const lowerName = (file.name || '').toLowerCase();

  if (mime === 'image/svg+xml' || /\.svg$/i.test(lowerName)) {
    return { valid: false, reason: 'SVG_NOT_ALLOWED' };
  }

  const isRasterMime = mime.startsWith('image/');
  const isKnownPhotoExt = /\.(jpe?g|jfif|png|webp|heic|heif|avif|gif|bmp|tiff?|ico)$/i.test(lowerName);

  if (!isRasterMime && !isKnownPhotoExt) {
    return { valid: false, reason: 'NOT_IMAGE' };
  }

  if (file.size > MAX_PROOF_UPLOAD_BYTES) {
    return { valid: false, reason: 'TOO_LARGE' };
  }

  return { valid: true };
}

export function saveOrderToLocalStore(order: Order): void {
  const orders = getStoredOrders();
  const updated = orders.some((o) => o.id === order.id || o.orderNumber === order.orderNumber)
    ? orders.map((o) => (o.id === order.id || o.orderNumber === order.orderNumber ? order : o))
    : [order, ...orders];
  saveStoredOrders(updated);
}

async function parseApiJsonSafely(response: Response): Promise<{ ok: boolean; data: any; technicalError?: string }> {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text().catch(() => '');

  if (!rawText) {
    return {
      ok: false,
      data: null,
      technicalError: `Server mengembalikan respons kosong (HTTP ${response.status}). Silakan coba lagi.`,
    };
  }

  if (!contentType.includes('application/json') && rawText.trim().startsWith('<')) {
    return {
      ok: false,
      data: null,
      technicalError: `Endpoint validasi API tidak merespons JSON (HTTP ${response.status}). Pastikan server backend aktif.`,
    };
  }

  try {
    const parsed = JSON.parse(rawText);
    return { ok: true, data: parsed };
  } catch {
    if (response.status === 404) {
      return {
        ok: false,
        data: null,
        technicalError:
          'Endpoint API backend tidak ditemukan di server ini (HTTP 404). Pastikan server backend Node/Express aktif dan menangani rute /api.',
      };
    }
    return {
      ok: false,
      data: null,
      technicalError: `Gagal membaca respons server (HTTP ${response.status}). Silakan coba beberapa saat lagi.`,
    };
  }
}

export async function submitPaymentProof(
  orderId: string,
  proof: {
    imageUrl: string;
    senderName: string;
    senderBank?: string;
    senderAccount?: string;
    transferAmount?: number;
    customerCode?: string;
    notes?: string;
  }
): Promise<Order> {
  const orders = getStoredOrders();
  const order = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
  const targetId = order?.id || orderId;
  const uploadedAt = new Date().toISOString();
  const optimizedImageUrl = await compressProofImageIfNeeded(proof.imageUrl);

  const orderSnapshot = order
    ? {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        customerEmail: order.customerEmail,
        customerWhatsApp: order.customerWhatsApp,
        customerCode: proof.customerCode || order.customerCode,
        items: order.items,
        uniqueCode: order.uniqueCode,
        paymentMethodCode: order.paymentMethodCode || 'QRIS',
      }
    : undefined;

  const postProof = async (idToPost: string) => {
    const authHeaders = await getUserAuthHeadersAsync();
    return fetch(`/api/orders/${encodeURIComponent(idToPost)}/payment-proof`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
        ...(order?.customerAccessToken ? { 'X-Order-Token': order.customerAccessToken } : {}),
      },
      credentials: 'include',
      body: JSON.stringify({
        orderId: idToPost,
        customerEmail: order?.customerEmail,
        customerAccessToken: order?.customerAccessToken,
        customerCode: proof.customerCode,
        paymentProof: {
          ...proof,
          imageUrl: optimizedImageUrl,
          uploadedAt,
        },
        orderSnapshot,
      }),
    });
  };

  let response: Response;
  try {
    response = await postProof(targetId);

    // If backend hasn't received the order yet (e.g. fast upload right after checkout), sync order first
    if (response.status === 404 && order) {
      const syncAuthHeaders = await getUserAuthHeadersAsync();
      const syncRes = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...syncAuthHeaders,
        },
        credentials: 'include',
        body: JSON.stringify({
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerName: order.customerName,
          customerEmail: order.customerEmail,
          customerWhatsApp: order.customerWhatsApp,
          items: order.items,
          uniqueCode: order.uniqueCode,
          paymentMethodCode: order.paymentMethodCode || 'QRIS',
        }),
      });
      const parsedSync = await parseApiJsonSafely(syncRes);
      if (!parsedSync.ok) {
        throw new Error(parsedSync.technicalError);
      }
      if (!syncRes.ok || !parsedSync.data?.success) {
        throw new Error(parsedSync.data?.error || 'Gagal menyinkronkan data pesanan ke server.');
      }
      const syncedId = parsedSync.data?.order?.id || targetId;
      response = await postProof(syncedId);
    }
  } catch (err: any) {
    if (err instanceof Error && err.message && !/failed to fetch|network|load failed/i.test(err.message)) {
      throw err;
    }
    throw new Error(
      'Gagal menghubungi server validasi pembayaran (masalah koneksi/jaringan). Bukti Anda belum ditolak—silakan coba lagi.'
    );
  }

  const parsedResult = await parseApiJsonSafely(response);
  if (!parsedResult.ok) {
    throw new Error(parsedResult.technicalError);
  }

  const data = parsedResult.data;
  if (!response.ok || !data?.success) {
    throw new Error(data?.error || 'Bukti pembayaran ditolak oleh sistem validasi.');
  }

  const serverOrder: Order = data.order || {
    ...(order as Order),
    status: 'PENDING',
    paymentProof: {
      ...proof,
      uploadedAt,
    },
  };

  // Never auto-mark as PAID or FULFILLED on proof upload; preserve PENDING status from server
  saveOrderToLocalStore(serverOrder);

  // If this uploaded proof belongs to the active pending checkout draft, clear the draft
  const draft = getPendingCheckoutDraft();
  if (draft?.activeOrder && (draft.activeOrder.id === serverOrder.id || draft.activeOrder.orderNumber === serverOrder.orderNumber)) {
    clearPendingCheckoutDraft();
  }

  return serverOrder;
}

export function lookupOrder(query: string, email?: string): Order | null {
  const orders = getStoredOrders();
  const q = query.trim().replace(/^#+/, '').toLowerCase();
  const cleanEmail = (email || '').trim().toLowerCase();

  if (q) {
    const order = orders.find(
      (o) =>
        o.orderNumber.replace(/^#+/, '').toLowerCase() === q ||
        o.id.toLowerCase() === q
    );
    if (order) return order;
  }

  if (cleanEmail) {
    const byEmail = orders.find((o) => (o.customerEmail || '').trim().toLowerCase() === cleanEmail);
    if (byEmail) return byEmail;
  }

  return null;
}

export function lookupOrders(query?: string, email?: string): Order[] {
  const orders = getStoredOrders();
  const q = (query || '').trim().replace(/^#+/, '').toLowerCase();
  const cleanEmail = (email || '').trim().toLowerCase();

  return orders.filter((o) => {
    const matchOrder =
      q &&
      (o.orderNumber.replace(/^#+/, '').toLowerCase() === q || o.id.toLowerCase() === q);
    const matchEmail = cleanEmail && (o.customerEmail || '').trim().toLowerCase() === cleanEmail;
    return Boolean(matchOrder || matchEmail);
  });
}

export function getAllOrders(): Order[] {
  return getStoredOrders();
}

export function getStoredOrderAccessTokens(): Array<{ orderId: string; token: string }> {
  return getStoredOrders()
    .filter((o) => Boolean(o.id && o.customerAccessToken))
    .map((o) => ({ orderId: o.id, token: o.customerAccessToken! }));
}

export function getStoredOrderAccessToken(orderNumberOrId: string): string | undefined {
  const q = orderNumberOrId.trim().replace(/^#+/, '').toLowerCase();
  if (!q) return undefined;
  const matched = getStoredOrders().find(
    (o) =>
      o.id.toLowerCase() === q || o.orderNumber.replace(/^#+/, '').toLowerCase() === q
  );
  return matched?.customerAccessToken;
}

export function getCachedCustomerNotifications(): CustomerNotification[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
    return raw ? (JSON.parse(raw) as CustomerNotification[]) : [];
  } catch {
    return [];
  }
}

function saveCachedCustomerNotifications(list: CustomerNotification[]): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_NOTIFICATIONS, JSON.stringify(list));
  } catch {
    // ignore storage quota
  }
}

export async function fetchCustomerNotifications(): Promise<{
  notifications: CustomerNotification[];
  unreadCount: number;
}> {
  const accessTokens = getStoredOrderAccessTokens();
  const cached = getCachedCustomerNotifications();
  if (accessTokens.length === 0) {
    return {
      notifications: cached,
      unreadCount: cached.filter((n) => !n.isRead).length,
    };
  }

  try {
    const res = await fetch('/api/customer/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ accessTokens }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.success && Array.isArray(data.notifications)) {
        saveCachedCustomerNotifications(data.notifications);
        return {
          notifications: data.notifications,
          unreadCount:
            typeof data.unreadCount === 'number'
              ? data.unreadCount
              : data.notifications.filter((n: CustomerNotification) => !n.isRead).length,
        };
      }
    }
  } catch {
    // Fallback to cached notifications if offline
  }

  return {
    notifications: cached,
    unreadCount: cached.filter((n) => !n.isRead).length,
  };
}

export async function markCustomerNotificationsRead(notificationIds?: string[]): Promise<number> {
  const accessTokens = getStoredOrderAccessTokens();
  const cached = getCachedCustomerNotifications();
  const idSet = notificationIds && notificationIds.length > 0 ? new Set(notificationIds) : null;
  const updatedLocal = cached.map((n) =>
    !idSet || idSet.has(n.id) ? { ...n, isRead: true } : n
  );
  saveCachedCustomerNotifications(updatedLocal);

  if (accessTokens.length === 0) {
    return updatedLocal.filter((n) => !n.isRead).length;
  }

  try {
    const res = await fetch('/api/customer/notifications/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessTokens, notificationIds }),
    });
    if (res.ok) {
      const data = await res.json();
      if (typeof data?.unreadCount === 'number') {
        return data.unreadCount;
      }
    }
  } catch {
    // ignore offline error
  }
  return updatedLocal.filter((n) => !n.isRead).length;
}

