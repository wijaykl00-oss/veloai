import crypto from 'crypto';
import express from 'express';

export interface AdminAccountRecord {
  id: string;
  username: string;
  email?: string;
  passwordHash: string; // format: "scrypt$<saltHex>$<derivedHex>"
  role: 'ADMIN';
  createdAt: string;
}

export interface AdminTokenPayload {
  sub: string; // adminId
  username: string;
  email?: string;
  role: 'ADMIN';
  iat: number;
  exp: number;
}

export const ADMIN_COOKIE_NAME = 'buybits_admin_token';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// Secret key lives strictly in backend memory/env — NEVER exposed to frontend
let fallbackSessionSecret: string | null = null;

export function setFallbackSessionSecret(secret: string): void {
  if (secret && typeof secret === 'string' && secret.trim().length >= 32) {
    fallbackSessionSecret = secret.trim();
  }
}

function getSessionSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret) {
    return envSecret;
  }
  if (!fallbackSessionSecret) {
    fallbackSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return fallbackSessionSecret;
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function createAdminSessionToken(admin: {
  id: string;
  username: string;
  email?: string;
  role: 'ADMIN';
}): string {
  const now = Date.now();
  const payload: AdminTokenPayload = {
    sub: admin.id,
    username: admin.username,
    email: admin.email,
    role: admin.role,
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined | null): AdminTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf-8')
    ) as AdminTokenPayload;

    if (
      !payload ||
      payload.role !== 'ADMIN' ||
      !payload.sub ||
      !payload.username ||
      typeof payload.exp !== 'number' ||
      Date.now() > payload.exp
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function extractAdminTokenFromRequest(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(';');
    for (const c of cookies) {
      const eqIdx = c.indexOf('=');
      if (eqIdx === -1) continue;
      const key = c.slice(0, eqIdx).trim();
      const val = c.slice(eqIdx + 1).trim();
      if (key === ADMIN_COOKIE_NAME) {
        return decodeURIComponent(val);
      }
    }
  }
  return null;
}

export interface AuthenticatedAdminRequest extends express.Request {
  admin?: AdminTokenPayload;
}

export function requireAdminAuth(
  req: AuthenticatedAdminRequest,
  res: express.Response,
  next: express.NextFunction
) {
  const token = extractAdminTokenFromRequest(req);
  const payload = verifyAdminSessionToken(token);

  if (!payload) {
    return res.status(401).json({
      success: false,
      error: 'Sesi admin tidak valid atau telah berakhir. Silakan login kembali.',
    });
  }

  if (payload.role !== 'ADMIN') {
    return res.status(403).json({
      success: false,
      error: 'Akses ditolak: hanya role ADMIN yang diizinkan.',
    });
  }

  req.admin = payload;
  next();
}

export function createCustomerOrderAccessToken(orderId: string, customerEmail: string): string {
  const normalized = `${orderId.trim()}:${customerEmail.trim().toLowerCase()}`;
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`order-access:${normalized}`)
    .digest('base64url')
    .slice(0, 32);
}

export function verifyCustomerOrderAccessToken(
  order: { id: string; customerEmail: string; customerAccessToken?: string },
  providedToken?: string | null
): boolean {
  if (!providedToken || typeof providedToken !== 'string') return false;
  const cleanProvided = providedToken.trim();
  if (!cleanProvided) return false;

  const expectedToken =
    order.customerAccessToken || createCustomerOrderAccessToken(order.id, order.customerEmail);
  const a = Buffer.from(cleanProvided, 'utf-8');
  const b = Buffer.from(expectedToken, 'utf-8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ==========================================
// CUSTOMER / RESELLER SESSION AUTH (HMAC-SHA256)
// ==========================================

export const CUSTOMER_COOKIE_NAME = 'buybits_user_token';
const CUSTOMER_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface CustomerTokenPayload {
  sub: string; // userId
  email: string;
  typ: 'CUSTOMER';
  iat: number;
  exp: number;
}

export function createCustomerSessionToken(user: { id: string; email: string }): string {
  const now = Date.now();
  const payload: CustomerTokenPayload = {
    sub: user.id,
    email: user.email.trim().toLowerCase(),
    typ: 'CUSTOMER',
    iat: now,
    exp: now + CUSTOMER_TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`customer-session:${encodedPayload}`)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyCustomerSessionToken(
  token: string | undefined | null
): CustomerTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`customer-session:${encodedPayload}`)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf-8')
    ) as CustomerTokenPayload;

    if (
      !payload ||
      payload.typ !== 'CUSTOMER' ||
      !payload.sub ||
      !payload.email ||
      typeof payload.exp !== 'number' ||
      Date.now() > payload.exp
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function extractCustomerTokenFromRequest(req: express.Request): string | null {
  const customHeader = req.headers['x-user-token'];
  if (typeof customHeader === 'string' && customHeader.trim()) {
    return customHeader.trim();
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    // Only use Bearer if it is a valid customer token (do not confuse with admin token)
    if (verifyCustomerSessionToken(bearer)) {
      return bearer;
    }
  }

  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(';');
    for (const c of cookies) {
      const eqIdx = c.indexOf('=');
      if (eqIdx === -1) continue;
      const key = c.slice(0, eqIdx).trim();
      const val = c.slice(eqIdx + 1).trim();
      if (key === CUSTOMER_COOKIE_NAME) {
        return decodeURIComponent(val);
      }
    }
  }
  return null;
}

export interface AuthenticatedCustomerRequest extends express.Request {
  customerSession?: CustomerTokenPayload;
}

export function requireCustomerAuth(
  req: AuthenticatedCustomerRequest,
  res: express.Response,
  next: express.NextFunction
) {
  const token = extractCustomerTokenFromRequest(req);
  const payload = verifyCustomerSessionToken(token);

  if (!payload) {
    return res.status(401).json({
      success: false,
      error: 'Silakan login terlebih dahulu untuk mengakses fitur ini.',
    });
  }

  req.customerSession = payload;
  next();
}
