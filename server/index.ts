import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath, pathToFileURL } from 'url';
import { db, dbMutex, CustomerAccountRecord } from './db.js';
import { cloudAuthStore, CloudStorageError } from './cloudAuthStore.js';
import { verifyFirebaseTokenAndFetchUser } from './firebaseAdmin.js';
import { getLastRemoteKvError } from './remoteStore.js';
import { generateDynamicQRIS } from './qris.js';
import { validateStockForCheckout, checkStockAvailabilitySync, fulfillOrderAtomically } from './inventory.js';
import { validateAndStorePaymentProof } from './proofValidator.js';
import {
  requireAdminAuth,
  requireCustomerAuth,
  hashPasswordScrypt,
  verifyPasswordScrypt,
  createAdminSessionToken,
  createCustomerSessionToken,
  verifyCustomerSessionToken,
  extractCustomerTokenFromRequest,
  createCustomerOrderAccessToken,
  verifyCustomerOrderAccessToken,
  ADMIN_COOKIE_NAME,
  CUSTOMER_COOKIE_NAME,
  AuthenticatedAdminRequest,
  AuthenticatedCustomerRequest,
} from './adminAuth.js';
import { ALL_PRODUCTS, findCatalogProduct, convertUsdToIdr, USD_TO_IDR_RATE, getFlashSaleCycleInfo } from '../src/data/products.js';
import {
  Order,
  CartItem,
  InventoryItem,
  Product,
  PaymentMethodCode,
  ResellerApplication,
  User,
  USDT_BEP20_WALLET_ADDRESS,
  USDT_BEP20_NETWORK,
} from '../src/types.js';
import {
  calculateResellerPriceIdr,
  isApprovedResellerAccount,
} from '../src/utils/resellerPricing.js';
import { initExchangeRateSystem, getExchangeRate, getExchangeRateDetails } from './exchangeRate.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize Exchange Rate System & Background Auto-Sync
initExchangeRateSystem();

const IS_PROD_RUNTIME = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET?.trim() || '';

function sanitizePlainText(value: unknown, maxLength = 200): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

function isAllowedCorsOrigin(origin?: string): boolean {
  if (!origin) return false;
  const configuredOrigin = process.env.APP_URL?.trim();
  if (configuredOrigin && origin === configuredOrigin) return true;
  if (/^https:\/\/(www\.)?buybits\.xyz$/i.test(origin)) return true;
  if (/^https:\/\/buybits[a-z0-9-]*\.vercel\.app$/i.test(origin)) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  return false;
}

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Restricted CORS policy for storefront, localhost, and Vercel previews
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isAllowedCorsOrigin(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
    res.header('Vary', 'Origin');
    res.header('Access-Control-Allow-Credentials', 'true');
  }
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, X-Webhook-Signature, X-Order-Token, X-User-Token, X-Firebase-Token');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// ==========================================
// 0. SECURITY & ANTI-SCRAPER DEFENSE MIDDLEWARE
// ==========================================
const rateLimitWindowMs = 60 * 1000; // 1 minute
const rateLimitBuckets: Array<Map<string, number[]>> = [];
const MAX_RATE_LIMIT_IPS = 10000;

// Periodically evict stale IPs so rate-limiter buckets never leak RAM unboundedly
setInterval(() => {
  const cutoff = Date.now() - rateLimitWindowMs;
  for (const bucket of rateLimitBuckets) {
    for (const [ip, timestamps] of bucket.entries()) {
      const active = timestamps.filter((t) => t > cutoff);
      if (active.length === 0) {
        bucket.delete(ip);
      } else if (active.length !== timestamps.length) {
        bucket.set(ip, active);
      }
    }
  }
}, 5 * 60 * 1000).unref();

// Lightweight zero-dependency gzip middleware for JSON/API responses > 2 KB
app.use((req, res, next) => {
  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (!acceptEncoding.includes('gzip') || !req.path.startsWith('/api')) {
    return next();
  }

  const origJson = res.json.bind(res);
  res.json = (body: any) => {
    try {
      const jsonStr = JSON.stringify(body);
      if (Buffer.byteLength(jsonStr, 'utf-8') <= 2048 || res.headersSent) {
        return origJson(body);
      }
      zlib.gzip(jsonStr, (err, compressed) => {
        if (err || res.headersSent) {
          return origJson(body);
        }
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Length', compressed.length.toString());
        res.end(compressed);
      });
      return res;
    } catch {
      return origJson(body);
    }
  };
  next();
});

// In-memory sliding window rate limiter with isolated per-route bucket
const apiRateLimiter = (maxRequestsPerMinute: number) => {
  const ipRequestHistory = new Map<string, number[]>();
  rateLimitBuckets.push(ipRequestHistory);

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const rawIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || '127.0.0.1';
    const now = Date.now();
    const timestamps = (ipRequestHistory.get(rawIp) || []).filter((time) => now - time < rateLimitWindowMs);

    if (timestamps.length >= maxRequestsPerMinute) {
      return res.status(429).json({
        success: false,
        error: 'Terlalu banyak permintaan (Rate limit exceeded). Silakan coba lagi dalam 1 menit.',
      });
    }

    if (!ipRequestHistory.has(rawIp) && ipRequestHistory.size >= MAX_RATE_LIMIT_IPS) {
      const oldestKey = ipRequestHistory.keys().next().value;
      if (oldestKey) ipRequestHistory.delete(oldestKey);
    }

    timestamps.push(now);
    ipRequestHistory.set(rawIp, timestamps);
    next();
  };
};

// Anti-bot & Headless Scraper Detection Middleware
const antiScraperDefense = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const ua = (req.headers['user-agent'] || '').toLowerCase();
  
  // Whitelist internal/local development health requests
  if (req.path === '/api/health') {
    return next();
  }

  const blockedBotSignatures = [
    'headlesschrome',
    'puppeteer',
    'playwright',
    'selenium',
    'phantomjs',
    'python-urllib',
    'python-requests',
    'aiohttp',
    'scrapy',
    'wget',
    'curl/',
    'postmanruntime',
    'node-fetch',
    'go-http-client',
    'libwww-perl',
  ];

  const isBlockedBot = blockedBotSignatures.some((sig) => ua.includes(sig));
  if (isBlockedBot) {
    console.warn(`[SECURITY 403] Bot scraper blocked from IP ${req.ip} with User-Agent: ${ua}`);
    return res.status(403).json({
      success: false,
      error: '403 Forbidden: Akses otomatis / Bot Scraper diblokir oleh Buybits Security Engine.',
    });
  }

  next();
};

app.use('/api', antiScraperDefense);
app.use('/api', apiRateLimiter(120)); // Max 120 req/min for general API
app.use('/api/orders/checkout', apiRateLimiter(20)); // Strict 20 req/min for checkout
app.use('/api', async (req, _res, next) => {
  // Skip loading monolithic orders KV blob for routes that use dedicated cloudAuthStore or static data
  if (
    req.path === '/health' ||
    req.path === '/products' ||
    req.path === '/exchange-rate' ||
    req.path.startsWith('/auth/') ||
    req.path.startsWith('/reseller/') ||
    req.path.startsWith('/admin/resellers')
  ) {
    return next();
  }
  try {
    await db.ensureReady();
  } catch (err) {
    console.error('[DB ensureReady Error]', err);
  }
  next();
});

// ==========================================
// 0.5 GET /api/health - Safe Cloud DB Health Diagnostic
// ==========================================
app.get('/api/health', async (_req, res) => {
  const cloudAuth = await cloudAuthStore.checkHealth();
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  return res.json({
    ok: true,
    cloudAuth,
    storageMode: db.getStorageMode(),
    lastKvError: getLastRemoteKvError(),
  });
});


// ==========================================
// 1. GET /api/products - Live catalog with stock & admin overrides
// ==========================================
app.get('/api/products', (_req, res) => {
  const cycle = getFlashSaleCycleInfo();
  const stockByProduct = db.getAvailableStockMap();
  const enrichActive = (list: Product[]) =>
    list
      .filter((prod) => prod.isActive !== false)
      .map((prod) => ({
        ...prod,
        availableStock: Math.max(stockByProduct.get(prod.id) || 0, prod.availableStock || 7, 1),
        isFlashSaleActive: prod.inFlashSaleBatch === cycle.currentBatch,
      }));

  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.json({
    success: true,
    products: enrichActive(db.getEffectiveAllProducts()),
    flashSaleProducts: enrichActive(db.getEffectiveFlashSaleProducts()),
    customerFavoriteProducts: enrichActive(db.getEffectiveCustomerFavoriteProducts()),
    currentFlashSaleBatch: cycle.currentBatch,
    secondsRemaining: cycle.secondsRemaining,
  });
});

// ==========================================
// 1.5 GET /api/exchange-rate - Realtime USD to IDR rate
// ==========================================
app.get('/api/exchange-rate', (_req, res) => {
  const details = getExchangeRateDetails();
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
  res.json({
    success: true,
    rate: details.rate,
    cnyRate: details.cnyRate,
    myrRate: details.myrRate,
    formattedRate: `Rp ${Math.round(details.rate).toLocaleString('id-ID')}`,
    lastUpdated: details.lastUpdated,
    source: details.source,
    expiresAt: details.expiresAt,
  });
});

interface ValidatedOrderOutcome {
  ok: boolean;
  httpStatus: number;
  order?: Order;
  qrisPayload?: string;
  finalTotalIdr?: number;
  totalUsdt?: number;
  expiresAt?: string;
  error?: string;
}

function toPublicCustomerUser(record: CustomerAccountRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    phone: record.phone,
    avatar: record.avatar,
    isVerifiedBuyer: record.isVerifiedBuyer,
    role: record.role || 'customer',
    is_reseller_approved: Boolean(record.is_reseller_approved === true),
    reseller_approved_at: record.reseller_approved_at,
  };
}

function extractFirebaseTokenFromRequest(req: express.Request): string | null {
  const fbHeader = req.headers['x-firebase-token'];
  if (typeof fbHeader === 'string' && fbHeader.trim()) {
    return fbHeader.trim();
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.split('.').length === 3) {
      return bearer;
    }
  }
  return null;
}

async function getAuthenticatedCustomerFromRequest(
  req: express.Request
): Promise<CustomerAccountRecord | null> {
  // 1. Primary: Firebase Auth ID Token verified cryptographically + live Firestore `users/{uid}` read
  const firebaseToken = extractFirebaseTokenFromRequest(req);
  if (firebaseToken) {
    try {
      const fbUser = await verifyFirebaseTokenAndFetchUser(firebaseToken);
      if (fbUser) return fbUser;
    } catch (err) {
      console.error('[Firebase Auth Lookup Error]', err);
    }
  }

  // 2. Fallback: Legacy HMAC session token (cookie / X-User-Token)
  const token = extractCustomerTokenFromRequest(req);
  const payload = verifyCustomerSessionToken(token);
  if (!payload) return null;
  try {
    return await cloudAuthStore.getUserById(payload.sub);
  } catch (err) {
    console.error('[Auth Session Lookup Error]', err);
    return null;
  }
}

/**
 * Shared server-side order creation & price/stock validation.
 * Used by both `/api/orders/checkout` and cold-start `/api/orders/:id/payment-proof` sync.
 * Strictly validates Reseller 20% discount against server-verified session & live DB status (anti-bypass).
 */
async function createAndSaveValidatedOrder(
  body: any,
  options: {
    lockAlreadyHeld?: boolean;
    authenticatedUser?: CustomerAccountRecord | null;
  } = {}
): Promise<ValidatedOrderOutcome> {
  const { customerName, customerEmail, customerWhatsApp, items } = body || {};

  if (!customerEmail || typeof customerEmail !== 'string' || !customerEmail.includes('@')) {
    return { ok: false, httpStatus: 400, error: 'Valid customer email is required' };
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    return { ok: false, httpStatus: 400, error: 'Cart cannot be empty' };
  }

  const requestedOrderId =
    typeof body.orderId === 'string' && /^ord-[a-zA-Z0-9-]+$/.test(body.orderId)
      ? body.orderId
      : null;

  if (requestedOrderId) {
    const existing = db.getOrderById(requestedOrderId);
    if (existing) {
      return {
        ok: true,
        httpStatus: 200,
        order: existing,
        qrisPayload: existing.qrisPayload || '',
        finalTotalIdr: existing.finalTotalIdr,
        totalUsdt: existing.totalUsdt,
        expiresAt: existing.expiresAt,
      };
    }
  }

  // Validate Stock first (avoid re-acquiring dbMutex if already inside locked handler)
  const stockPayload = items.map((it: any) => ({
    productId: it.productId || it.product?.id,
    quantity: it.quantity || 1,
  }));
  const stockValidation = options.lockAlreadyHeld
    ? checkStockAvailabilitySync(stockPayload)
    : await validateStockForCheckout(stockPayload);

  if (!stockValidation.valid) {
    return {
      ok: false,
      httpStatus: 400,
      error: `Stok produk berikut habis atau tidak mencukupi: ${stockValidation.outOfStockProducts.join(', ')}`,
    };
  }

  // Server-Side Price Calculation (Do NOT trust client prices or client reseller flags)
  const cycle = getFlashSaleCycleInfo();
  const currentRate = getExchangeRate();
  const verifiedUser = options.authenticatedUser || null;
  const isApprovedReseller = isApprovedResellerAccount(verifiedUser);
  let baseTotalIdr = 0;
  let resellerDiscountTotalIdr = 0;
  let anyResellerDiscountApplied = false;
  const validatedCartItems: CartItem[] = [];

  for (const item of items) {
    const prodId = item.productId || item.product?.id;
    const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
    const serverProduct = db.getEffectiveCatalogProduct(prodId);

    if (!serverProduct) {
      return { ok: false, httpStatus: 400, error: `Invalid product ID: ${prodId}` };
    }
    if (serverProduct.isActive === false) {
      return {
        ok: false,
        httpStatus: 400,
        error: `Produk ${serverProduct.name} sedang tidak aktif atau dinonaktifkan admin.`,
      };
    }

    const requestedTierLabel = item.selectedTier?.label || item.product?.selectedTier?.label;
    const matchedTier = requestedTierLabel
      ? serverProduct.tiers?.find((t) => t.label === requestedTierLabel)
      : undefined;

    const isFlashSale = serverProduct.inFlashSaleBatch === cycle.currentBatch;
    const serverFinalPriceUsd =
      matchedTier?.priceUsd ??
      serverProduct.flashSalePriceUsd ??
      (isFlashSale && !serverProduct.discountPercent
        ? Number((serverProduct.priceUsd * 0.2).toFixed(2))
        : serverProduct.priceUsd);

    const normalUnitIdr =
      matchedTier?.price ??
      serverProduct.priceIdr ??
      Math.round(serverFinalPriceUsd * currentRate);

    // Strictly evaluate 20% reseller discount ONLY when session is an approved reseller AND normalUnitIdr > 50000
    const pricing = calculateResellerPriceIdr(normalUnitIdr, isApprovedReseller);
    const itemUnitIdr = pricing.finalPriceIdr;
    const itemUnitUsd = Math.round((itemUnitIdr / currentRate) * 100) / 100;

    if (pricing.isResellerDiscountApplied) {
      anyResellerDiscountApplied = true;
      resellerDiscountTotalIdr += pricing.discountAmountIdr * quantity;
    }

    baseTotalIdr += itemUnitIdr * quantity;

    validatedCartItems.push({
      product: matchedTier ? { ...serverProduct, selectedTier: matchedTier } : serverProduct,
      quantity,
      isFlashSale,
      finalPriceUsd: itemUnitUsd,
      finalPriceIdr: itemUnitIdr,
      originalUnitIdr: normalUnitIdr,
      resellerDiscountApplied: pricing.isResellerDiscountApplied,
      resellerDiscountPercent: pricing.discountPercent,
      selectedTier: matchedTier,
    });
  }

  const paymentMethodCode: PaymentMethodCode =
    body.paymentMethodCode === 'USDT_BEP20' ? 'USDT_BEP20' : 'QRIS';
  const isUsdt = paymentMethodCode === 'USDT_BEP20';

  const uniqueCode = isUsdt
    ? 0
    : body.uniqueCode && body.uniqueCode >= 100 && body.uniqueCode <= 999
    ? body.uniqueCode
    : Math.floor(100 + Math.random() * 900);
  const finalTotalIdr = isUsdt
    ? Math.round(baseTotalIdr)
    : Math.floor(baseTotalIdr / 1000) * 1000 + uniqueCode;
  const calculatedTotalUsd = Math.round((finalTotalIdr / currentRate) * 100) / 100;
  const totalUsdt = isUsdt
    ? Math.max(0.01, Math.round((baseTotalIdr / currentRate) * 100) / 100)
    : undefined;

  const timestamp = Date.now();
  const requestedOrderNumber =
    typeof body.orderNumber === 'string' && /^AIS-[a-zA-Z0-9-]+$/.test(body.orderNumber)
      ? body.orderNumber
      : null;

  const orderId =
    requestedOrderId || `ord-${timestamp}-${crypto.randomBytes(3).toString('hex')}`;

  let orderNumber =
    requestedOrderNumber && !db.getOrderById(requestedOrderNumber)
      ? requestedOrderNumber
      : `AIS-${timestamp.toString().slice(-6)}`;
  if (db.getOrderById(orderNumber)) {
    for (let i = 0; i < 10; i++) {
      const candidate = `AIS-${timestamp.toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;
      if (!db.getOrderById(candidate)) {
        orderNumber = candidate;
        break;
      }
    }
    if (db.getOrderById(orderNumber)) {
      orderNumber = `AIS-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    }
  }

  const expiresAt = new Date(timestamp + 15 * 60 * 1000).toISOString();

  const qrisPayload = isUsdt
    ? ''
    : generateDynamicQRIS({
        amount: finalTotalIdr,
        orderId: orderNumber,
        merchantName: 'BUYBITS ID OFFICIAL',
      });

  const cleanEmail = customerEmail.trim().toLowerCase();
  const customerCode =
    typeof body.customerCode === 'string' && body.customerCode.trim()
      ? body.customerCode.trim().slice(0, 80)
      : undefined;
  const customerAccessToken = createCustomerOrderAccessToken(orderId, cleanEmail);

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
    customerName: sanitizePlainText(customerName, 100) || 'Pelanggan Buybits',
    customerEmail: cleanEmail,
    customerWhatsApp: sanitizePlainText(customerWhatsApp, 32) || undefined,
    customerCode: sanitizePlainText(customerCode, 80) || undefined,
    customerAccessToken,
    resellerApplied: anyResellerDiscountApplied,
    resellerDiscountTotalIdr: anyResellerDiscountApplied ? resellerDiscountTotalIdr : 0,
    resellerUserId: anyResellerDiscountApplied && verifiedUser ? verifiedUser.id : undefined,
    items: validatedCartItems,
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

  db.saveOrder(newOrder);

  return {
    ok: true,
    httpStatus: 201,
    order: newOrder,
    qrisPayload,
    finalTotalIdr,
    totalUsdt,
    expiresAt,
  };
}

// ==========================================
// 2. POST /api/orders/checkout - Server Price Validation & Dynamic QRIS Generation
// ==========================================
app.post('/api/orders/checkout', async (req, res) => {
  try {
    const authenticatedUser = await getAuthenticatedCustomerFromRequest(req);
    const outcome = await createAndSaveValidatedOrder(req.body, { authenticatedUser });
    if (!outcome.ok) {
      return res.status(outcome.httpStatus).json({ success: false, error: outcome.error });
    }
    await db.flushPersistence();

    res.status(outcome.httpStatus).json({
      success: true,
      order: outcome.order,
      qrisPayload: outcome.qrisPayload,
      finalTotalIdr: outcome.finalTotalIdr,
      totalUsdt: outcome.totalUsdt,
      expiresAt: outcome.expiresAt,
    });
  } catch (err: any) {
    console.error('[API Checkout Error]', err);
    res.status(500).json({ success: false, error: err.message || 'Internal server error during checkout' });
  }
});

function isOrderAuthorizedForCustomer(
  order: Order,
  email?: unknown,
  token?: unknown
): boolean {
  const tokenStr = typeof token === 'string' ? token.trim() : '';
  if (tokenStr && verifyCustomerOrderAccessToken(order, tokenStr)) {
    return true;
  }
  const emailStr = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (emailStr && order.customerEmail.toLowerCase() === emailStr) {
    return true;
  }
  return false;
}

function sanitizeOrderForPublicLookup(order: Order): Order {
  // Check expiration only if customer has NOT uploaded payment proof yet
  if (order.status === 'PENDING' && !order.paymentProof && order.expiresAt) {
    if (new Date() > new Date(order.expiresAt)) {
      order.status = 'EXPIRED';
      db.saveOrder(order);
    }
  }

  const accessToken =
    order.customerAccessToken || createCustomerOrderAccessToken(order.id, order.customerEmail);

  return {
    ...order,
    customerAccessToken: accessToken,
  };
}

// ==========================================
// 3. GET /api/orders - Authorized Exact Single-Order Lookup by orderNumber
// ==========================================
app.get('/api/orders', async (req, res) => {
  const { orderNumber, q, id, email, token } = req.query;
  const headerToken = req.headers['x-order-token'];
  const effectiveToken = typeof token === 'string' ? token : typeof headerToken === 'string' ? headerToken : '';

  const rawQuery =
    typeof orderNumber === 'string'
      ? orderNumber
      : typeof q === 'string'
      ? q
      : typeof id === 'string'
      ? id
      : '';
  const cleanQuery = rawQuery.trim().replace(/^#+/, '');
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!cleanQuery) {
    return res.status(400).json({
      success: false,
      error: 'Masukkan Nomor Pesanan / Invoice Anda untuk melacak pesanan.',
    });
  }

  const primaryOrder = db.getOrderById(cleanQuery);
  if (!primaryOrder || primaryOrder.deletedAt) {
    return res.status(404).json({
      success: false,
      error: 'Pesanan tidak ditemukan. Periksa kembali Nomor Pesanan Anda.',
    });
  }

  if (!isOrderAuthorizedForCustomer(primaryOrder, cleanEmail, effectiveToken)) {
    return res.status(403).json({
      success: false,
      code: 'ACCESS_TOKEN_OR_EMAIL_REQUIRED',
      error:
        'Untuk menjaga privasi data pelanggan, masukkan Email pembeli yang terdaftar atau gunakan browser yang dipakai saat checkout.',
    });
  }

  const sanitizedOrder = sanitizeOrderForPublicLookup(primaryOrder);
  await db.flushPersistence();

  return res.json({
    success: true,
    order: sanitizedOrder,
  });
});

// ==========================================
// 3a. GET /api/orders/:id - Authorized Order Status & Credentials
// ==========================================
app.get('/api/orders/:id', async (req, res) => {
  const { id } = req.params;
  const { email, token } = req.query;
  const headerToken = req.headers['x-order-token'];
  const effectiveToken = typeof token === 'string' ? token : typeof headerToken === 'string' ? headerToken : '';

  const order = db.getOrderById(id);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Pesanan tidak ditemukan' });
  }

  if (!isOrderAuthorizedForCustomer(order, email, effectiveToken)) {
    return res.status(403).json({
      success: false,
      code: 'ACCESS_TOKEN_OR_EMAIL_REQUIRED',
      error: 'Untuk keamanan privasi, sertakan Email pembeli atau token akses pesanan yang valid.',
    });
  }

  const sanitizedOrder = sanitizeOrderForPublicLookup(order);
  await db.flushPersistence();

  res.json({
    success: true,
    order: sanitizedOrder,
  });
});

// ==========================================
// 3c. CUSTOMER NOTIFICATIONS (Token-Authenticated Per-Customer)
// ==========================================
function extractVerifiedCustomerOrderIds(accessTokens: unknown): Set<string> {
  const verified = new Set<string>();
  if (!Array.isArray(accessTokens)) return verified;

  for (const item of accessTokens) {
    if (!item || typeof item !== 'object') continue;
    const orderId = typeof (item as any).orderId === 'string' ? (item as any).orderId.trim() : '';
    const token = typeof (item as any).token === 'string' ? (item as any).token.trim() : '';
    if (!orderId || !token) continue;

    const order = db.getOrderById(orderId);
    if (!order) continue;
    if (verifyCustomerOrderAccessToken(order, token)) {
      verified.add(order.id);
    }
  }
  return verified;
}

app.post('/api/customer/notifications', (req, res) => {
  const { accessTokens, orders } = req.body || {};
  const verifiedOrderIds = extractVerifiedCustomerOrderIds(accessTokens ?? orders);
  const notifications = db.getCustomerNotificationsForOrderIds(verifiedOrderIds);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return res.json({
    success: true,
    notifications,
    unreadCount,
  });
});

app.post('/api/customer/notifications/read', async (req, res) => {
  const { accessTokens, orders, notificationIds } = req.body || {};
  const verifiedOrderIds = extractVerifiedCustomerOrderIds(accessTokens ?? orders);
  db.markCustomerNotificationsRead(verifiedOrderIds, notificationIds);
  await db.flushPersistence();

  const notifications = db.getCustomerNotificationsForOrderIds(verifiedOrderIds);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return res.json({
    success: true,
    unreadCount,
  });
});

// ==========================================
// 3b. POST /api/orders/:id/payment-proof - Upload & Validate Payment Proof
// ==========================================
app.post('/api/orders/:id/payment-proof', async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const { id } = req.params;
    const { paymentProof, orderSnapshot } = req.body;

    let order = db.getOrderById(id);
    if (!order && orderSnapshot && typeof orderSnapshot === 'object') {
      const authenticatedUser = await getAuthenticatedCustomerFromRequest(req);
      const created = await createAndSaveValidatedOrder(
        {
          ...orderSnapshot,
          orderId: orderSnapshot.orderId || orderSnapshot.id || id,
        },
        { lockAlreadyHeld: true, authenticatedUser }
      );
      if (!created.ok) {
        return res.status(created.httpStatus).json({
          success: false,
          uploadStatus: 'FAILED',
          validationStatus: 'ERROR',
          error: created.error,
        });
      }
      order = created.order;
    }

    if (!order || order.deletedAt) {
      return res.status(404).json({
        success: false,
        uploadStatus: 'FAILED',
        validationStatus: 'ERROR',
        error: 'Pesanan tidak ditemukan.',
      });
    }

    if (order.status === 'PAID' || order.status === 'FULFILLED') {
      return res.status(409).json({
        success: false,
        uploadStatus: 'FAILED',
        validationStatus: 'ERROR',
        error: 'Pesanan ini sudah lunas dan terverifikasi.',
      });
    }

    // Cegah pihak asing menimpa bukti pembayaran PENDING milik pelanggan lain yang sudah terunggah
    if (order.paymentProof && order.status === 'PENDING') {
      const providedToken =
        (typeof req.body?.customerAccessToken === 'string' && req.body.customerAccessToken) ||
        (typeof req.headers['x-order-token'] === 'string' && req.headers['x-order-token']) ||
        '';
      const providedEmail =
        typeof req.body?.customerEmail === 'string'
          ? req.body.customerEmail
          : typeof req.body?.orderSnapshot?.customerEmail === 'string'
          ? req.body.orderSnapshot.customerEmail
          : '';
      if (!isOrderAuthorizedForCustomer(order, providedEmail, providedToken)) {
        return res.status(403).json({
          success: false,
          uploadStatus: 'FAILED',
          validationStatus: 'ERROR',
          error: 'Anda tidak memiliki otorisasi untuk mengubah bukti pembayaran pesanan ini.',
        });
      }
    }

    if (!paymentProof || !paymentProof.imageUrl) {
      return res.status(400).json({
        success: false,
        uploadStatus: 'FAILED',
        validationStatus: 'REJECTED',
        error: 'Bukti pembayaran (gambar) wajib diunggah.',
      });
    }

    // Run full backend validation (MIME, <= 5MB, magic bytes, anti-reuse hash, flexible AI Vision check)
    const outcome = await validateAndStorePaymentProof({
      orderId: order.id,
      expectedAmountIdr: order.finalTotalIdr,
      expectedAmountUsdt: order.totalUsdt,
      paymentCurrency: order.paymentCurrency || 'IDR',
      imageDataUrl: paymentProof.imageUrl,
      findDuplicateOrderByHash: (hash, currentOrderId) => db.findOrderByProofHash(hash, currentOrderId),
    });

    if (!outcome.accepted) {
      return res.status(outcome.httpStatus).json({
        success: false,
        uploadStatus: 'REJECTED',
        validationStatus: outcome.validation?.status || 'REJECTED',
        error: outcome.error || 'Bukti pembayaran ditolak.',
        validation: outcome.validation,
      });
    }

    const submittedCustomerCode =
      typeof paymentProof.customerCode === 'string' && paymentProof.customerCode.trim()
        ? paymentProof.customerCode.trim().slice(0, 80)
        : typeof req.body?.customerCode === 'string' && req.body.customerCode.trim()
        ? req.body.customerCode.trim().slice(0, 80)
        : order.customerCode;

    if (submittedCustomerCode) {
      order.customerCode = submittedCustomerCode;
    }

    order.paymentProof = {
      imageUrl: paymentProof.imageUrl,
      senderName:
        sanitizePlainText(
          paymentProof.senderName || outcome.validation?.extractedSender || order.customerName,
          100
        ) || order.customerName,
      senderBank:
        sanitizePlainText(
          outcome.validation?.extractedBank ||
            paymentProof.senderBank ||
            (order.paymentMethodCode === 'USDT_BEP20' ? 'USDT (BEP20)' : 'QRIS / E-Wallet / Bank'),
          80
        ),
      senderAccount: sanitizePlainText(paymentProof.senderAccount, 80),
      transferAmount:
        outcome.validation?.extractedAmount ??
        paymentProof.transferAmount ??
        (order.paymentCurrency === 'USDT' ? order.totalUsdt : order.finalTotalIdr),
      customerCode: submittedCustomerCode ? sanitizePlainText(submittedCustomerCode, 80) : undefined,
      notes: sanitizePlainText(paymentProof.notes, 200),
      uploadedAt: paymentProof.uploadedAt || new Date().toISOString(),
      fileHash: outcome.fileHash,
      mimeType: outcome.mimeType,
      fileSizeBytes: outcome.fileSizeBytes,
      storedFilePath: outcome.storedFilePath,
      validation: outcome.validation,
    };

    // If order was previously REJECTED or FAILED, allow re-upload and move back to PENDING for admin review
    order.status = 'PENDING';
    order.rejectionReason = undefined;
    if (!order.customerAccessToken) {
      order.customerAccessToken = createCustomerOrderAccessToken(order.id, order.customerEmail);
    }

    // IMPORTANT: Never auto-upgrade order status to PAID or FULFILLED on proof upload.
    // Status remains PENDING until verified by admin or official payment webhook.
    db.saveOrder(order);
    await db.flushPersistence();

    const statusMessage =
      outcome.validation?.status === 'VALID'
        ? 'Bukti pembayaran lolos pemeriksaan awal dan menunggu verifikasi admin.'
        : 'Bukti pembayaran diterima dan masuk antrean pemeriksaan manual admin.';

    return res.json({
      success: true,
      uploadStatus: 'UPLOADED',
      validationStatus: outcome.validation?.status || 'REVIEW',
      message: statusMessage,
      order,
      validation: outcome.validation,
    });
  } catch (err: any) {
    console.error('[Payment Proof Upload Error]', err);
    return res.status(500).json({
      success: false,
      uploadStatus: 'ERROR',
      validationStatus: 'ERROR',
      error: err?.message || 'Terjadi masalah teknis pada server saat memvalidasi bukti pembayaran.',
    });
  } finally {
    release();
  }
});

// ==========================================
// 4. POST /api/webhooks/payment - Webhook Receiver with Mandatory Verification & Idempotency
// ==========================================
app.post('/api/webhooks/payment', async (req, res) => {
  try {
    const { orderId, amount, transactionId, status, signature } = req.body || {};
    const headerSignature = req.headers['x-webhook-signature'];
    const providedSignature =
      typeof headerSignature === 'string' && headerSignature.trim()
        ? headerSignature.trim()
        : typeof signature === 'string'
        ? signature.trim()
        : '';

    if (!orderId || !amount || !transactionId) {
      return res.status(400).json({ success: false, error: 'Missing required webhook parameters' });
    }

    // Strict HMAC signature verification — NEVER skip verification when signature is omitted
    if (!WEBHOOK_SECRET || !providedSignature) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: WEBHOOK_SECRET and valid HMAC signature are required.',
      });
    }

    const expectedSignature = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(`${orderId}:${amount}:${transactionId}`)
      .digest('hex');

    const sigBufA = Buffer.from(providedSignature, 'utf-8');
    const sigBufB = Buffer.from(expectedSignature, 'utf-8');
    if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
      return res.status(401).json({ success: false, error: 'Invalid webhook signature' });
    }

    // Idempotency Check: Prevent duplicate webhook processing
    if (db.isWebhookProcessed(transactionId)) {
      const existingOrder = db.getOrderById(orderId);
      return res.status(200).json({
        success: true,
        message: 'Webhook duplicate already processed (Idempotent)',
        order: existingOrder,
      });
    }

    const order = db.getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: `Order ${orderId} not found` });
    }

    // Amount validation: must match finalTotalIdr exactly
    if (Number(amount) !== Number(order.finalTotalIdr)) {
      return res.status(400).json({
        success: false,
        error: `Nominal pembayaran tidak sesuai (Diharapkan: ${order.finalTotalIdr}, Diterima: ${amount})`,
      });
    }

    if (status === 'FAILED' || status === 'CANCELLED') {
      order.status = 'FAILED';
      db.saveOrder(order);
      db.recordProcessedWebhook(transactionId, order.id, Number(amount));
      return res.json({ success: true, message: 'Order marked as FAILED', order });
    }

    if (status === 'PAID' || status === 'SUCCESS' || !status) {
      // Execute atomic fulfillment with mutex lock
      const fulfillment = await fulfillOrderAtomically(order.id, transactionId);

      if (!fulfillment.success) {
        return res.status(500).json({
          success: false,
          error: `Gagal memproses alokasi produk: ${fulfillment.error}`,
        });
      }

      // Record successful webhook
      db.recordProcessedWebhook(transactionId, order.id, Number(amount));

      return res.json({
        success: true,
        message: 'Pembayaran terverifikasi, akun digital berhasil dialokasikan',
        order: fulfillment.order,
      });
    }

    res.status(400).json({ success: false, error: 'Unsupported payment status' });
  } catch (err: any) {
    console.error('[API Webhook Error]', err);
    res.status(500).json({ success: false, error: err.message || 'Internal webhook error' });
  }
});

// ==========================================
// 5. ADMIN AUTH & PROTECTED ADMIN APIS
// ==========================================

// POST /api/admin/login (accepts admin email or username)
app.post('/api/admin/login', apiRateLimiter(8), async (req, res) => {
  if (IS_PROD_RUNTIME && db.isUsingCompromisedDefaultAdminCredential()) {
    return res.status(503).json({
      success: false,
      error:
        'Akses admin dikunci sementara demi keamanan: harap set ADMIN_PASSWORD atau ADMIN_PASSWORD_HASH yang baru di Environment Variables server lalu redeploy.',
    });
  }

  const { identifier, email, username, password } = req.body || {};
  const rawIdentifier =
    typeof identifier === 'string'
      ? identifier
      : typeof email === 'string'
      ? email
      : typeof username === 'string'
      ? username
      : '';
  const loginIdentifier = rawIdentifier.trim();

  if (!loginIdentifier || !password || typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Email admin dan password wajib diisi.',
    });
  }

  const adminRecord = db.getAdminByIdentifier(loginIdentifier);
  if (!adminRecord || adminRecord.role !== 'ADMIN' || !verifyPasswordScrypt(password, adminRecord.passwordHash)) {
    return res.status(401).json({
      success: false,
      error: 'Email atau password admin tidak valid.',
    });
  }

  const token = createAdminSessionToken({
    id: adminRecord.id,
    username: adminRecord.username,
    email: adminRecord.email,
    role: 'ADMIN',
  });

  db.addAuditLog({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: '-',
    orderNumber: '-',
    action: 'LOGIN',
    adminId: adminRecord.id,
    adminUsername: adminRecord.username,
    timestamp: new Date().toISOString(),
  });
  await db.flushPersistence();

  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 12 * 60 * 60 * 1000,
    secure: process.env.NODE_ENV === 'production',
  });

  return res.json({
    success: true,
    token,
    admin: {
      id: adminRecord.id,
      username: adminRecord.username,
      email: adminRecord.email,
      role: adminRecord.role,
    },
  });
});

// POST /api/admin/logout
app.post('/api/admin/logout', (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { path: '/' });
  return res.json({ success: true });
});

// GET /api/admin/me
app.get('/api/admin/me', requireAdminAuth, (req: AuthenticatedAdminRequest, res) => {
  return res.json({
    success: true,
    admin: {
      id: req.admin!.sub,
      username: req.admin!.username,
      email: req.admin!.email,
      role: req.admin!.role,
    },
  });
});

function computeAdminOrderStats(allOrders: Order[]) {
  const seenIds = new Set<string>();
  let totalPaidTransactions = 0;
  let totalPaidRevenueIdr = 0;
  let pendingTransactions = 0;
  let failedTransactions = 0;
  let waitingVerification = 0;

  for (const o of allOrders) {
    if (!o?.id || o.deletedAt || seenIds.has(o.id)) continue;
    seenIds.add(o.id);

    if (o.status === 'PAID' || o.status === 'FULFILLED') {
      totalPaidTransactions += 1;
      totalPaidRevenueIdr += Number(o.finalTotalIdr) || 0;
    } else if (o.status === 'FAILED' || o.status === 'REJECTED') {
      failedTransactions += 1;
    } else if (o.status === 'PENDING') {
      pendingTransactions += 1;
      if (o.paymentProof) {
        waitingVerification += 1;
      }
    }
  }

  return {
    totalPaidTransactions,
    totalPaidRevenueIdr,
    pendingTransactions,
    failedTransactions,
    waitingVerification,
    approvedPayments: totalPaidTransactions,
    rejectedPayments: failedTransactions,
  };
}

function applyAdminOrderDecision(
  order: Order,
  targetStatus: 'PAID' | 'REJECTED' | 'FAILED',
  admin: { sub: string; username: string },
  options: { reason?: string; requireProofForPaid?: boolean } = {}
): { ok: true; message: string } | { ok: false; httpStatus: number; error: string } {
  if (order.deletedAt) {
    return {
      ok: false,
      httpStatus: 404,
      error: `Pesanan #${order.orderNumber} sudah dihapus dari riwayat aktif.`,
    };
  }

  if (targetStatus === 'PAID') {
    if (options.requireProofForPaid && !order.paymentProof) {
      return {
        ok: false,
        httpStatus: 400,
        error: 'Pesanan ini belum memiliki bukti transfer untuk diverifikasi.',
      };
    }
    if (order.status === 'PAID' || order.status === 'FULFILLED') {
      return {
        ok: false,
        httpStatus: 409,
        error: `Pesanan #${order.orderNumber} sudah diverifikasi lunas sebelumnya${order.verifiedByAdminName ? ` oleh ${order.verifiedByAdminName}` : ''}.`,
      };
    }
    if (order.status === 'REJECTED' || order.status === 'FAILED') {
      return {
        ok: false,
        httpStatus: 409,
        error: `Pesanan #${order.orderNumber} berstatus ${order.status}. Pelanggan harus mengunggah bukti baru terlebih dahulu.`,
      };
    }

    const now = new Date().toISOString();
    order.status = 'PAID';
    order.paidAt = now;
    order.verifiedByAdminId = admin.sub;
    order.verifiedByAdminName = admin.username;
    order.verifiedAt = now;
    order.rejectionReason = undefined;
    order.adminHistory = [
      ...(order.adminHistory || []),
      {
        action: 'APPROVE',
        adminId: admin.sub,
        adminUsername: admin.username,
        timestamp: now,
      },
    ];

    db.saveOrder(order);
    db.addCustomerNotification({
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerEmail: order.customerEmail,
      status: 'PAID',
      title: 'Pembayaran Berhasil Diverifikasi!',
      message: 'Pembayaran Berhasil Diverifikasi! Pesanan Anda telah disetujui oleh admin.',
      verifiedByAdminName: admin.username,
      verifiedAt: now,
      createdAt: now,
      isRead: false,
    });
    db.addAuditLog({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      action: 'APPROVE',
      adminId: admin.sub,
      adminUsername: admin.username,
      timestamp: now,
    });

    return {
      ok: true,
      message: `Pembayaran pesanan #${order.orderNumber} berhasil diterima (PAID).`,
    };
  }

  // REJECTED / FAILED
  if (order.status === 'PAID' || order.status === 'FULFILLED') {
    return {
      ok: false,
      httpStatus: 409,
      error: `Pesanan #${order.orderNumber} sudah berstatus ${order.status} dan tidak dapat ditolak.`,
    };
  }
  if (order.status === 'REJECTED' || order.status === 'FAILED') {
    return {
      ok: false,
      httpStatus: 409,
      error: `Pesanan #${order.orderNumber} sudah berstatus ${order.status} sebelumnya.`,
    };
  }

  const cleanReason =
    options.reason?.trim() || 'Pembayaran ditolak atau tidak valid menurut verifikasi admin.';
  const now = new Date().toISOString();
  order.status = targetStatus;
  order.rejectionReason = cleanReason;
  order.verifiedByAdminId = admin.sub;
  order.verifiedByAdminName = admin.username;
  order.verifiedAt = now;
  if (order.paymentProof?.validation) {
    order.paymentProof.validation = {
      ...order.paymentProof.validation,
      status: 'REJECTED',
      reason: cleanReason,
    };
  }
  order.adminHistory = [
    ...(order.adminHistory || []),
    {
      action: targetStatus === 'FAILED' ? 'STATUS_UPDATE' : 'REJECT',
      adminId: admin.sub,
      adminUsername: admin.username,
      reason: cleanReason,
      timestamp: now,
    },
  ];

  db.saveOrder(order);
  db.addCustomerNotification({
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerEmail: order.customerEmail,
    status: 'FAILED',
    title: 'Pembayaran Ditolak',
    message: 'Pembayaran Ditolak. Silakan periksa kembali bukti pembayaran Anda.',
    rejectionReason: cleanReason,
    verifiedByAdminName: admin.username,
    verifiedAt: now,
    createdAt: now,
    isRead: false,
  });
  db.addAuditLog({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    action: targetStatus === 'FAILED' ? 'STATUS_UPDATE' : 'REJECT',
    adminId: admin.sub,
    adminUsername: admin.username,
    reason: cleanReason,
    timestamp: now,
  });

  return {
    ok: true,
    message:
      targetStatus === 'FAILED'
        ? `Status pesanan #${order.orderNumber} diubah menjadi FAILED.`
        : `Pembayaran pesanan #${order.orderNumber} ditolak. Pelanggan dapat mengunggah bukti baru.`,
  };
}

// POST /api/analytics/visit (Public, records unique storefront visitors persistently)
app.post('/api/analytics/visit', apiRateLimiter(60), async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const rawVisitorId =
      typeof req.body?.visitorId === 'string' && req.body.visitorId.trim().length > 0
        ? req.body.visitorId.trim()
        : `anon-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const outcome = db.recordWebsiteVisit(rawVisitorId);
    await db.flushPersistence();

    return res.json({
      success: true,
      visitorCount: outcome.visitorCount,
      isNewVisitor: outcome.isNewVisitor,
    });
  } catch (err: any) {
    console.error('[Analytics Visit Error]', err);
    return res.status(500).json({ success: false, error: 'Gagal mencatat kunjungan.' });
  } finally {
    release();
  }
});

// GET /api/admin/orders (Protected)
app.get('/api/admin/orders', requireAdminAuth, (_req, res) => {
  const activeOrders = db.getActiveOrders();
  const stats = computeAdminOrderStats(activeOrders);

  return res.json({
    success: true,
    orders: activeOrders,
    stats,
    visitorCount: db.getVisitorCount(),
    storageMode: db.getStorageMode(),
    auditLogs: db.getAuditLogs().slice(0, 50),
  });
});

// POST /api/admin/orders/:id/status (Protected + Concurrency Safe)
app.post('/api/admin/orders/:id/status', requireAdminAuth, async (req: AuthenticatedAdminRequest, res) => {
  const release = await dbMutex.acquire();
  try {
    const { id } = req.params;
    const { status, reason } = req.body || {};

    if (status !== 'PAID' && status !== 'FAILED') {
      return res.status(400).json({
        success: false,
        error: 'Status tujuan harus PAID atau FAILED.',
      });
    }

    const order = db.getOrderById(id);
    if (!order || order.deletedAt) {
      return res.status(404).json({ success: false, error: 'Pesanan tidak ditemukan.' });
    }

    const result = applyAdminOrderDecision(order, status, req.admin!, {
      reason: typeof reason === 'string' ? reason : undefined,
      requireProofForPaid: false,
    });

    if ('error' in result) {
      return res.status(result.httpStatus).json({ success: false, error: result.error });
    }

    await db.flushPersistence();

    return res.json({
      success: true,
      message: result.message,
      order,
      stats: computeAdminOrderStats(db.getActiveOrders()),
    });
  } finally {
    release();
  }
});

// DELETE /api/admin/orders/:id - Soft Delete Paid/Failed Order History (Protected + Concurrency Safe)
app.delete('/api/admin/orders/:id', requireAdminAuth, async (req: AuthenticatedAdminRequest, res) => {
  const release = await dbMutex.acquire();
  try {
    const { id } = req.params;
    const order = db.getOrderById(id);
    if (!order || order.deletedAt) {
      return res.status(404).json({ success: false, error: 'Riwayat transaksi tidak ditemukan.' });
    }

    if (order.status === 'PENDING') {
      return res.status(400).json({
        success: false,
        error: 'Transaksi berstatus PENDING harus diverifikasi (TERIMA / TOLAK) sebelum dihapus.',
      });
    }

    const deleted = db.softDeleteOrder(order.id, req.admin!.username);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Gagal menghapus riwayat transaksi.' });
    }

    db.addAuditLog({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      action: 'DELETE',
      adminId: req.admin!.sub,
      adminUsername: req.admin!.username,
      reason: `Soft delete riwayat transaksi #${order.orderNumber} (${order.status})`,
      timestamp: deleted.deletedAt || new Date().toISOString(),
    });

    await db.flushPersistence();

    return res.json({
      success: true,
      message: `Riwayat transaksi #${order.orderNumber} berhasil dihapus (soft delete).`,
      deletedOrderId: order.id,
      stats: computeAdminOrderStats(db.getActiveOrders()),
    });
  } finally {
    release();
  }
});

// POST /api/admin/orders/:id/approve (Protected + Concurrency Safe)
app.post('/api/admin/orders/:id/approve', requireAdminAuth, async (req: AuthenticatedAdminRequest, res) => {
  const release = await dbMutex.acquire();
  try {
    const order = db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Pesanan tidak ditemukan.' });
    }

    const result = applyAdminOrderDecision(order, 'PAID', req.admin!, {
      requireProofForPaid: true,
    });
    if ('error' in result) {
      return res.status(result.httpStatus).json({ success: false, error: result.error });
    }

    await db.flushPersistence();

    return res.json({
      success: true,
      message: result.message,
      order,
    });
  } finally {
    release();
  }
});

// POST /api/admin/orders/:id/reject (Protected + Concurrency Safe)
app.post('/api/admin/orders/:id/reject', requireAdminAuth, async (req: AuthenticatedAdminRequest, res) => {
  const release = await dbMutex.acquire();
  try {
    const { reason } = req.body || {};
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Alasan penolakan wajib diisi oleh admin.',
      });
    }

    const order = db.getOrderById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Pesanan tidak ditemukan.' });
    }

    const result = applyAdminOrderDecision(order, 'REJECTED', req.admin!, { reason });
    if ('error' in result) {
      return res.status(result.httpStatus).json({ success: false, error: result.error });
    }

    await db.flushPersistence();

    return res.json({
      success: true,
      message: result.message,
      order,
    });
  } finally {
    release();
  }
});

// POST /api/admin/orders/purge - Recovery cleanup to remove compromised order/notification history (Protected)
app.post('/api/admin/orders/purge', requireAdminAuth, async (req: AuthenticatedAdminRequest, res) => {
  const release = await dbMutex.acquire();
  try {
    const { confirmation } = req.body || {};
    if (confirmation !== 'PULIHKAN_RIWAYAT_BERSIH') {
      return res.status(400).json({
        success: false,
        error: 'Konfirmasi pemulihan tidak valid.',
      });
    }

    const purgedCount = db.purgeOrdersAndNotifications(req.admin!.username);
    await db.flushPersistence();

    return res.json({
      success: true,
      purgedCount,
      message: `${purgedCount} riwayat transaksi terkompromi berhasil dibersihkan dari database.`,
      orders: [],
      stats: computeAdminOrderStats([]),
    });
  } finally {
    release();
  }
});

// GET /api/admin/inventory (Protected)
app.get('/api/admin/inventory', requireAdminAuth, (req, res) => {
  const inventory = db.getInventory();
  const summary = ALL_PRODUCTS.map((prod) => ({
    productId: prod.id,
    productName: prod.name,
    availableStock: inventory.filter((i) => i.productId === prod.id && i.status === 'AVAILABLE').length,
    soldCount: inventory.filter((i) => i.productId === prod.id && i.status === 'SOLD').length,
  }));

  res.json({
    success: true,
    inventory,
    summary,
  });
});

// POST /api/admin/inventory/add - Add single or bulk items (Protected)
app.post('/api/admin/inventory/add', requireAdminAuth, async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const { productId, rawText, itemType } = req.body;
    const product = ALL_PRODUCTS.find((p) => p.id === productId);

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    if (!rawText || typeof rawText !== 'string') {
      return res.status(400).json({ success: false, error: 'rawText is required' });
    }

    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const newItems: InventoryItem[] = [];
    const now = new Date().toISOString();

    for (const line of lines) {
      const randId = `inv-${productId}-${Date.now().toString().slice(-4)}-${Math.random().toString(36).substring(2, 6)}`;
      
      if (itemType === 'LICENSE_KEY' || product.category === 'API' || line.startsWith('sk-')) {
        newItems.push({
          id: randId,
          productId,
          productName: product.name,
          type: 'LICENSE_KEY',
          licenseKey: line,
          loginUrl: 'https://platform.openai.com/api-keys',
          instructions: 'Salin API Key di atas ke environment variable Anda.',
          status: 'AVAILABLE',
          createdAt: now,
        });
      } else {
        // Assume format email:password or email|password
        const [accountEmail, accountPassword] = line.includes('|') ? line.split('|') : line.split(':');
        const loginUrl =
          product.brand === 'claude'
            ? 'https://claude.ai/login'
            : product.brand === 'chatgpt'
            ? 'https://chatgpt.com/auth/login'
            : product.brand === 'cursor'
            ? 'https://cursor.com/login'
            : 'https://gemini.google.com/app';

        newItems.push({
          id: randId,
          productId,
          productName: product.name,
          type: 'ACCOUNT',
          accountEmail: accountEmail?.trim() || line,
          accountPassword: accountPassword?.trim() || `Pass#${Math.random().toString(36).slice(-6)}!`,
          loginUrl,
          instructions: 'Gunakan kredensial ini untuk login ke platform resmi.',
          status: 'AVAILABLE',
          createdAt: now,
        });
      }
    }

    db.addInventoryItems(newItems);

    res.status(201).json({
      success: true,
      addedCount: newItems.length,
      items: newItems,
    });
  } finally {
    release();
  }
});

// ==========================================
// 6. CUSTOMER AUTH & RESELLER SYSTEM APIS (CLOUD-BACKED)
// ==========================================

function handleCloudStoreError(res: express.Response, err: any, fallbackMessage: string) {
  if (err instanceof CloudStorageError) {
    return res.status(err.httpStatus).json({
      success: false,
      code: 'CLOUD_STORAGE_ERROR',
      provider: err.provider,
      error: err.message,
    });
  }
  console.error('[CloudAuth API Error]', err);
  return res.status(500).json({
    success: false,
    error: err?.message || fallbackMessage,
  });
}

async function generateUniqueCloudResellerTicketCode(): Promise<string> {
  const existingApps = await cloudAuthStore.listResellerApplications();
  const existing = new Set(existingApps.map((a) => (a.ticket_code || '').toUpperCase()));
  for (let i = 0; i < 25; i++) {
    const candidate = `RSL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    if (!existing.has(candidate)) {
      return candidate;
    }
  }
  return `RSL-${Date.now().toString(36).slice(-6).toUpperCase()}`;
}

// POST /api/auth/register
app.post('/api/auth/register', apiRateLimiter(15), async (req, res) => {
  const release = await dbMutex.acquire();
  try {
    const rawName = sanitizePlainText(req.body?.name, 80);
    const rawEmail = sanitizePlainText(req.body?.email, 120).toLowerCase();
    const rawPhone = sanitizePlainText(req.body?.phone, 32);
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawName || rawName.length < 2) {
      return res.status(400).json({ success: false, error: 'Nama lengkap minimal 2 karakter.' });
    }
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({ success: false, error: 'Alamat email tidak valid.' });
    }
    if (rawPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'Password minimal 6 karakter.' });
    }

    const existing = await cloudAuthStore.getUserByEmail(rawEmail);
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.',
      });
    }

    const now = new Date().toISOString();
    const userRecord: CustomerAccountRecord = {
      id: `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name: rawName,
      email: rawEmail,
      phone: rawPhone || undefined,
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(rawName || rawEmail)}`,
      passwordHash: hashPasswordScrypt(rawPassword),
      isVerifiedBuyer: true,
      role: 'customer',
      is_reseller_approved: false,
      createdAt: now,
      updatedAt: now,
    };

    const savedUser = await cloudAuthStore.saveUser(userRecord);

    const token = createCustomerSessionToken({ id: savedUser.id, email: savedUser.email });
    res.cookie(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      secure: IS_PROD_RUNTIME,
    });

    return res.status(201).json({
      success: true,
      token,
      provider: cloudAuthStore.getProvider(),
      user: toPublicCustomerUser(savedUser),
    });
  } catch (err: any) {
    return handleCloudStoreError(res, err, 'Gagal mendaftarkan akun baru.');
  } finally {
    release();
  }
});

// POST /api/auth/login
app.post('/api/auth/login', apiRateLimiter(20), async (req, res) => {
  try {
    const rawEmail = sanitizePlainText(req.body?.email, 120).toLowerCase();
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawEmail || !rawPassword) {
      return res.status(400).json({
        success: false,
        error: 'Email dan password wajib diisi.',
      });
    }

    const userRecord = await cloudAuthStore.getUserByEmail(rawEmail);
    if (!userRecord || !verifyPasswordScrypt(rawPassword, userRecord.passwordHash)) {
      return res.status(401).json({
        success: false,
        error: 'Email atau password tidak sesuai. Jika belum punya akun, silakan daftar terlebih dahulu.',
      });
    }

    const token = createCustomerSessionToken({ id: userRecord.id, email: userRecord.email });
    res.cookie(CUSTOMER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60 * 1000,
      secure: IS_PROD_RUNTIME,
    });

    return res.json({
      success: true,
      token,
      provider: cloudAuthStore.getProvider(),
      user: toPublicCustomerUser(userRecord),
    });
  } catch (err: any) {
    return handleCloudStoreError(res, err, 'Gagal memproses login.');
  }
});

// GET /api/auth/me (Always reads live user role & is_reseller_approved from cloud DB)
app.get('/api/auth/me', async (req, res) => {
  const firebaseToken = extractFirebaseTokenFromRequest(req);
  if (firebaseToken) {
    try {
      const fbUser = await verifyFirebaseTokenAndFetchUser(firebaseToken);
      if (!fbUser) {
        return res.status(401).json({
          success: false,
          error: 'Sesi Firebase tidak valid atau telah berakhir.',
        });
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.json({
        success: true,
        provider: 'FIREBASE_FIRESTORE',
        user: toPublicCustomerUser(fbUser),
      });
    } catch (err: any) {
      return handleCloudStoreError(res, err, 'Gagal memverifikasi sesi Firebase.');
    }
  }

  const token = extractCustomerTokenFromRequest(req);
  const payload = verifyCustomerSessionToken(token);
  if (!payload) {
    return res.status(401).json({
      success: false,
      error: 'Sesi pengguna tidak aktif.',
    });
  }

  try {
    const userRecord = await cloudAuthStore.getUserById(payload.sub);
    if (!userRecord) {
      return res.status(401).json({
        success: false,
        error: 'Akun tidak ditemukan. Silakan login kembali.',
      });
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res.json({
      success: true,
      provider: cloudAuthStore.getProvider(),
      user: toPublicCustomerUser(userRecord),
    });
  } catch (err: any) {
    return handleCloudStoreError(res, err, 'Gagal memverifikasi sesi akun.');
  }
});

// POST /api/auth/logout
app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(CUSTOMER_COOKIE_NAME, { path: '/' });
  return res.json({ success: true });
});

// GET /api/reseller/applications/me (Requires authenticated user)
app.get(
  '/api/reseller/applications/me',
  requireCustomerAuth,
  async (req: AuthenticatedCustomerRequest, res) => {
    try {
      const userRecord = await cloudAuthStore.getUserById(req.customerSession!.sub);
      if (!userRecord) {
        return res.status(401).json({
          success: false,
          error: 'Akun tidak ditemukan. Silakan login kembali.',
        });
      }

      const rawApps = await cloudAuthStore.listResellerApplicationsByUserId(userRecord.id);
      const applications = rawApps.map((appItem) => ({
        ...appItem,
        user_is_reseller_approved: Boolean(userRecord.is_reseller_approved),
        user_role: userRecord.role,
      }));

      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.json({
        success: true,
        provider: cloudAuthStore.getProvider(),
        user: toPublicCustomerUser(userRecord),
        applications,
      });
    } catch (err: any) {
      return handleCloudStoreError(res, err, 'Gagal memuat riwayat pengajuan reseller.');
    }
  }
);

// POST /api/reseller/applications (Requires authenticated user; email & user_id bound strictly to session)
app.post(
  '/api/reseller/applications',
  apiRateLimiter(12),
  requireCustomerAuth,
  async (req: AuthenticatedCustomerRequest, res) => {
    const release = await dbMutex.acquire();
    try {
      const userRecord = await cloudAuthStore.getUserById(req.customerSession!.sub);
      if (!userRecord) {
        return res.status(401).json({
          success: false,
          error: 'Sesi akun tidak valid. Silakan login ulang.',
        });
      }

      if (userRecord.is_reseller_approved) {
        return res.status(409).json({
          success: false,
          error: 'Akun Anda sudah terdaftar dan aktif sebagai Reseller resmi BuyBits.',
        });
      }

      const existingApps = await cloudAuthStore.listResellerApplicationsByUserId(userRecord.id);
      const activePending = existingApps.find((a) => a.status === 'pending');
      if (activePending) {
        return res.status(409).json({
          success: false,
          error: `Anda sudah memiliki pengajuan aktif (${activePending.ticket_code}) yang sedang menunggu ACC Admin.`,
          existingApplication: activePending,
        });
      }

      const nama = sanitizePlainText(req.body?.nama, 100);
      const nama_bank_ewallet = sanitizePlainText(req.body?.nama_bank_ewallet, 80);
      const nama_rekening = sanitizePlainText(req.body?.nama_rekening, 100);
      const alamat_usdt_bep20 = sanitizePlainText(req.body?.alamat_usdt_bep20, 120);
      const url_sosmed = sanitizePlainText(req.body?.url_sosmed, 240);

      if (!nama || nama.length < 2) {
        return res.status(400).json({ success: false, error: 'Nama lengkap wajib diisi (minimal 2 karakter).' });
      }
      if (!nama_bank_ewallet || nama_bank_ewallet.length < 2) {
        return res.status(400).json({ success: false, error: 'Nama Bank / E-Wallet wajib diisi.' });
      }
      if (!nama_rekening || nama_rekening.length < 2) {
        return res.status(400).json({ success: false, error: 'Nama Pemilik Rekening wajib diisi.' });
      }
      if (!url_sosmed || url_sosmed.length < 4) {
        return res.status(400).json({ success: false, error: 'URL Sosial Media / Toko wajib diisi.' });
      }

      const now = new Date().toISOString();
      const ticketCode = await generateUniqueCloudResellerTicketCode();
      const application: ResellerApplication = {
        id: `rsl-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        ticket_code: ticketCode,
        user_id: userRecord.id,
        nama,
        email: userRecord.email,
        nama_bank_ewallet,
        nama_rekening,
        alamat_usdt_bep20: alamat_usdt_bep20 || undefined,
        url_sosmed,
        status: 'pending',
        created_at: now,
      };

      const savedApp = await cloudAuthStore.saveResellerApplication(application);

      return res.status(201).json({
        success: true,
        message: 'Pendaftaran reseller berhasil dikirim dan sedang menunggu ACC Admin.',
        application: savedApp,
      });
    } catch (err: any) {
      return handleCloudStoreError(res, err, 'Gagal menyimpan pengajuan reseller.');
    } finally {
      release();
    }
  }
);

// ==========================================
// 7. ADMIN RESELLER MANAGEMENT APIS (Protected, Cloud-Backed)
// ==========================================

async function buildAdminResellerPayload() {
  const [allUsers, rawApplications] = await Promise.all([
    cloudAuthStore.listUsers(),
    cloudAuthStore.listResellerApplications(),
  ]);
  const usersById = new Map(allUsers.map((u) => [u.id, u]));
  const applications = rawApplications.map((appItem) => {
    const linkedUser = usersById.get(appItem.user_id);
    return {
      ...appItem,
      user_is_reseller_approved: Boolean(linkedUser?.is_reseller_approved),
      user_role: linkedUser?.role || 'customer',
    };
  });

  const stats = {
    total: applications.length,
    pending: applications.filter((a) => a.status === 'pending').length,
    approved: applications.filter((a) => a.status === 'approved').length,
    rejected: applications.filter((a) => a.status === 'rejected').length,
    activeResellers: allUsers.filter((u) => u.is_reseller_approved === true).length,
  };

  return { applications, stats, provider: cloudAuthStore.getProvider() };
}

// GET /api/admin/resellers
app.get('/api/admin/resellers', requireAdminAuth, async (_req, res) => {
  try {
    const payload = await buildAdminResellerPayload();
    return res.json({
      success: true,
      ...payload,
    });
  } catch (err: any) {
    return handleCloudStoreError(res, err, 'Gagal memuat daftar pengajuan reseller.');
  }
});

// POST /api/admin/resellers/:id/approve
app.post(
  '/api/admin/resellers/:id/approve',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res) => {
    const release = await dbMutex.acquire();
    try {
      const application = await cloudAuthStore.getResellerApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ success: false, error: 'Pengajuan reseller tidak ditemukan.' });
      }

      const linkedUser = await cloudAuthStore.getUserById(application.user_id);
      if (!linkedUser) {
        return res.status(404).json({
          success: false,
          error: 'Akun user terkait pengajuan ini tidak ditemukan di database.',
        });
      }

      const now = new Date().toISOString();
      application.status = 'approved';
      application.reviewed_by = req.admin!.username;
      application.reviewed_at = now;
      application.revoked_at = undefined;
      application.admin_note = sanitizePlainText(req.body?.note, 200) || 'Disetujui oleh admin.';

      await cloudAuthStore.saveResellerApplication(application);
      await cloudAuthStore.setUserResellerStatus(linkedUser.id, true);
      db.addAuditLog({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId: application.id,
        orderNumber: application.ticket_code,
        action: 'RESELLER_APPROVE',
        adminId: req.admin!.sub,
        adminUsername: req.admin!.username,
        reason: `ACC Reseller ${application.ticket_code} (${linkedUser.email})`,
        timestamp: now,
      });

      return res.json({
        success: true,
        message: `Pengajuan ${application.ticket_code} disetujui! Akun ${linkedUser.email} kini aktif sebagai Reseller (-20%).`,
        application: {
          ...application,
          user_is_reseller_approved: true,
          user_role: 'reseller',
        },
        ...(await buildAdminResellerPayload()),
      });
    } catch (err: any) {
      return handleCloudStoreError(res, err, 'Gagal menyetujui pengajuan reseller.');
    } finally {
      release();
    }
  }
);

// POST /api/admin/resellers/:id/reject
app.post(
  '/api/admin/resellers/:id/reject',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res) => {
    const release = await dbMutex.acquire();
    try {
      const application = await cloudAuthStore.getResellerApplicationById(req.params.id);
      if (!application) {
        return res.status(404).json({ success: false, error: 'Pengajuan reseller tidak ditemukan.' });
      }

      const now = new Date().toISOString();
      const note =
        sanitizePlainText(req.body?.reason || req.body?.note, 200) ||
        'Pengajuan ditolak oleh admin.';

      application.status = 'rejected';
      application.reviewed_by = req.admin!.username;
      application.reviewed_at = now;
      application.admin_note = note;

      await cloudAuthStore.saveResellerApplication(application);
      const linkedUser = await cloudAuthStore.getUserById(application.user_id);
      if (linkedUser?.is_reseller_approved) {
        await cloudAuthStore.setUserResellerStatus(application.user_id, false);
      }

      db.addAuditLog({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId: application.id,
        orderNumber: application.ticket_code,
        action: 'RESELLER_REJECT',
        adminId: req.admin!.sub,
        adminUsername: req.admin!.username,
        reason: `Tolak Reseller ${application.ticket_code}: ${note}`,
        timestamp: now,
      });

      return res.json({
        success: true,
        message: `Pengajuan ${application.ticket_code} telah ditolak.`,
        application,
        ...(await buildAdminResellerPayload()),
      });
    } catch (err: any) {
      return handleCloudStoreError(res, err, 'Gagal menolak pengajuan reseller.');
    } finally {
      release();
    }
  }
);

// POST /api/admin/resellers/:id/revoke (Revoke active reseller status from user)
app.post(
  '/api/admin/resellers/:id/revoke',
  requireAdminAuth,
  async (req: AuthenticatedAdminRequest, res) => {
    const release = await dbMutex.acquire();
    try {
      const targetId = req.params.id;
      const application = await cloudAuthStore.getResellerApplicationById(targetId);
      const targetUserId = application ? application.user_id : targetId;
      const linkedUser = await cloudAuthStore.getUserById(targetUserId);

      if (!linkedUser) {
        return res.status(404).json({ success: false, error: 'Akun reseller tidak ditemukan.' });
      }

      const now = new Date().toISOString();
      const note =
        sanitizePlainText(req.body?.reason || req.body?.note, 200) ||
        'Status reseller dicabut oleh admin.';

      await cloudAuthStore.setUserResellerStatus(linkedUser.id, false);

      // Mark approved application(s) of this user as revoked/rejected so UI stays consistent
      const userApps = await cloudAuthStore.listResellerApplicationsByUserId(linkedUser.id);
      for (const appItem of userApps) {
        if (appItem.status === 'approved' || (application && appItem.id === application.id)) {
          appItem.status = 'rejected';
          appItem.revoked_at = now;
          appItem.reviewed_by = req.admin!.username;
          appItem.reviewed_at = now;
          appItem.admin_note = note;
          await cloudAuthStore.saveResellerApplication(appItem);
        }
      }

      db.addAuditLog({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderId: application?.id || linkedUser.id,
        orderNumber: application?.ticket_code || linkedUser.email,
        action: 'RESELLER_REVOKE',
        adminId: req.admin!.sub,
        adminUsername: req.admin!.username,
        reason: `Cabut status reseller ${linkedUser.email}: ${note}`,
        timestamp: now,
      });

      return res.json({
        success: true,
        message: `Status reseller untuk ${linkedUser.email} berhasil dicabut. Harga akun kembali normal.`,
        ...(await buildAdminResellerPayload()),
      });
    } catch (err: any) {
      return handleCloudStoreError(res, err, 'Gagal mencabut status reseller.');
    } finally {
      release();
    }
  }
);

// Ensure unknown /api/* routes always return JSON 404 (never HTML or plain text)
app.use('/api/*', (_req, res) => {
  return res.status(404).json({
    success: false,
    uploadStatus: 'FAILED',
    validationStatus: 'ERROR',
    error: 'Endpoint API tidak ditemukan.',
  });
});

// Serve production Vite bundle (dist/) when running Express directly via `npm start`
const __serverFilename = fileURLToPath(import.meta.url);
const __serverDirname = path.dirname(__serverFilename);
const distDir = path.resolve(__serverDirname, '../dist');
const distIndexHtml = path.join(distDir, 'index.html');
const isStandaloneEntry =
  !!process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (!process.env.VERCEL && (isStandaloneEntry || process.env.NODE_ENV === 'production') && fs.existsSync(distIndexHtml)) {
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (/\.(png|jpg|jpeg|webp|svg|ico)$/i.test(filePath)) {
          res.setHeader('Cache-Control', 'public, max-age=604800');
        } else if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(distIndexHtml);
  });
}

// Global JSON error handler so API routes never return HTML error pages
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({
      success: false,
      uploadStatus: 'FAILED',
      validationStatus: 'REJECTED',
      error: 'Ukuran file melebihi batas yang dapat diproses server (maksimal 5 MB).',
    });
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({
      success: false,
      uploadStatus: 'ERROR',
      validationStatus: 'ERROR',
      error: 'Format request JSON tidak valid.',
    });
  }
  console.error('[Unhandled Server Error]', err);
  return res.status(err?.status || 500).json({
    success: false,
    uploadStatus: 'ERROR',
    validationStatus: 'ERROR',
    error: err?.message || 'Terjadi kesalahan teknis pada server.',
  });
});

export { app, PORT };

if (
  !process.env.VERCEL &&
  process.env.VITE_API_MIDDLEWARE !== '1' &&
  process.env.NODE_ENV !== 'test'
) {
  app.listen(PORT, () => {
    console.log(`[Buybits Backend] Server running on http://localhost:${PORT}`);
  });
}
