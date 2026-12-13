/**
 * Server-side Firebase Admin SDK & Cryptographic Firebase ID Token Verifier.
 *
 * Supports:
 * 1. Full Firebase Admin SDK via `FIREBASE_SERVICE_ACCOUNT_JSON` (raw JSON or base64 JSON)
 *    OR split env vars (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`).
 * 2. Zero-secret cryptographic RS256 verification of Firebase ID Tokens against Google's
 *    official public x509 certificates + Firestore REST lookup with the caller's verified ID token,
 *    so checkout anti-bypass reseller checks work even before a Service Account key is uploaded.
 */

import crypto from 'crypto';
import { initializeApp, getApps, cert, App as AdminApp } from 'firebase-admin/app';
import { getFirestore as getAdminFirestore, Firestore as AdminFirestore } from 'firebase-admin/firestore';
import { getAuth as getAdminAuth, Auth as AdminAuth } from 'firebase-admin/auth';
import { CustomerAccountRecord } from './db.js';
import { UserRole } from '../src/types.js';

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface CachedCerts {
  certs: Record<string, string>;
  expiresAt: number;
}

let cachedCerts: CachedCerts | null = null;
let adminAppInstance: AdminApp | null = null;
let adminInitError: string | null = null;
let adminInitAttempted = false;

export function getFirebaseProjectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    ''
  );
}

function parseServiceAccountFromEnv(): {
  projectId: string;
  clientEmail: string;
  privateKey: string;
} | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf-8');
      const parsed = JSON.parse(decoded);
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: String(parsed.project_id),
          clientEmail: String(parsed.client_email),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
        };
      }
    } catch (err: any) {
      adminInitError = `FIREBASE_SERVICE_ACCOUNT_JSON tidak valid: ${err?.message || 'parse error'}`;
      console.error('[FirebaseAdmin]', adminInitError);
    }
  }

  const projectId = getFirebaseProjectId();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim() || '';
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (projectId && clientEmail && privateKey) {
    return { projectId, clientEmail, privateKey };
  }

  return null;
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(parseServiceAccountFromEnv());
}

export function getFirebaseAdminInitError(): string | null {
  return adminInitError;
}

export function getFirebaseAdminServices(): {
  app: AdminApp;
  db: AdminFirestore;
  auth: AdminAuth;
} | null {
  if (adminAppInstance) {
    return {
      app: adminAppInstance,
      db: getAdminFirestore(adminAppInstance),
      auth: getAdminAuth(adminAppInstance),
    };
  }

  if (adminInitAttempted && !adminAppInstance) {
    return null;
  }
  adminInitAttempted = true;

  const sa = parseServiceAccountFromEnv();
  if (!sa) {
    return null;
  }

  try {
    const existing = getApps();
    adminAppInstance =
      existing.length > 0
        ? existing[0]
        : initializeApp({
            credential: cert({
              projectId: sa.projectId,
              clientEmail: sa.clientEmail,
              privateKey: sa.privateKey,
            }),
            projectId: sa.projectId,
          });
    adminInitError = null;
    return {
      app: adminAppInstance,
      db: getAdminFirestore(adminAppInstance),
      auth: getAdminAuth(adminAppInstance),
    };
  } catch (err: any) {
    adminInitError = err?.message || 'Gagal menginisialisasi Firebase Admin SDK';
    console.error('[FirebaseAdmin] Init failed:', adminInitError);
    return null;
  }
}

// ==========================================
// GOOGLE PUBLIC X509 RS256 VERIFICATION (FALLBACK WHEN SERVICE ACCOUNT IS NOT YET SET)
// ==========================================

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.certs;
  }

  const res = await fetch(GOOGLE_SECURETOKEN_CERTS_URL, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to fetch Firebase public keys (HTTP ${res.status})`);
  }

  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3600 * 1000;
  const certs = (await res.json()) as Record<string, string>;
  cachedCerts = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}

export interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  name?: string;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken | null> {
  if (!idToken || typeof idToken !== 'string') return null;
  const trimmed = idToken.trim();
  if (!trimmed || trimmed.split('.').length !== 3) return null;

  // Prefer Firebase Admin Auth if configured
  const adminSvc = getFirebaseAdminServices();
  if (adminSvc) {
    try {
      const decoded = await adminSvc.auth.verifyIdToken(trimmed);
      if (!decoded?.uid) return null;
      return {
        uid: decoded.uid,
        email: (decoded.email || '').toLowerCase(),
        name: typeof decoded.name === 'string' ? decoded.name : undefined,
      };
    } catch {
      return null;
    }
  }

  // Fallback: verify RS256 signature directly against Google's official x509 certs
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;

  try {
    const [encodedHeader, encodedPayload, encodedSig] = trimmed.split('.');
    const header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf-8'));
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf-8'));

    if (header.alg !== 'RS256' || typeof header.kid !== 'string') return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (
      payload.aud !== projectId ||
      payload.iss !== `https://securetoken.google.com/${projectId}` ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300
    ) {
      return null;
    }

    const certs = await getGoogleSecureTokenCerts();
    const certPem = certs[header.kid];
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    verifier.end();
    const sigBuf = Buffer.from(encodedSig, 'base64url');
    if (!verifier.verify(certPem, sigBuf)) {
      return null;
    }

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.toLowerCase() : '',
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
  } catch {
    return null;
  }
}

function decodeFirestoreRestField(field: any): any {
  if (!field || typeof field !== 'object') return undefined;
  if ('stringValue' in field) return field.stringValue;
  if ('booleanValue' in field) return field.booleanValue;
  if ('integerValue' in field) return Number(field.integerValue);
  if ('doubleValue' in field) return Number(field.doubleValue);
  if ('nullValue' in field) return undefined;
  if ('timestampValue' in field) return field.timestampValue;
  return undefined;
}

/**
 * Verifies a Firebase ID Token AND reads the live `users/{uid}` document from Cloud Firestore
 * (using Firebase Admin SDK if configured, or Firestore REST API authenticated as the user).
 */
export async function verifyFirebaseTokenAndFetchUser(
  idToken: string
): Promise<CustomerAccountRecord | null> {
  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified) return null;

  const adminSvc = getFirebaseAdminServices();
  if (adminSvc) {
    try {
      const snap = await adminSvc.db.collection('users').doc(verified.uid).get();
      if (!snap.exists) {
        return {
          id: verified.uid,
          name: verified.name || verified.email.split('@')[0] || 'Member',
          email: verified.email,
          avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(verified.email || verified.uid)}`,
          passwordHash: '',
          isVerifiedBuyer: true,
          role: 'customer',
          is_reseller_approved: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      }
      const d = snap.data() || {};
      return {
        id: String(d.id || verified.uid),
        name: String(d.name || verified.name || ''),
        email: String(d.email || verified.email).toLowerCase(),
        phone: d.phone || undefined,
        avatar: String(d.avatar || ''),
        passwordHash: '',
        isVerifiedBuyer: d.isVerifiedBuyer !== false,
        role: (d.role === 'reseller' ? 'reseller' : 'customer') as UserRole,
        is_reseller_approved: Boolean(d.is_reseller_approved === true),
        reseller_approved_at: d.reseller_approved_at || undefined,
        reseller_revoked_at: d.reseller_revoked_at || undefined,
        createdAt: String(d.createdAt || new Date().toISOString()),
        updatedAt: String(d.updatedAt || new Date().toISOString()),
      };
    } catch (err) {
      console.error('[FirebaseAdmin] Failed reading user profile:', err);
      return null;
    }
  }

  // Fallback via Firestore REST API using the caller's verified Firebase ID Token
  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)/documents/users/${encodeURIComponent(verified.uid)}`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken.trim()}` },
      cache: 'no-store',
    });
    if (res.status === 404) {
      return {
        id: verified.uid,
        name: verified.name || verified.email.split('@')[0] || 'Member',
        email: verified.email,
        avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(verified.email || verified.uid)}`,
        passwordHash: '',
        isVerifiedBuyer: true,
        role: 'customer',
        is_reseller_approved: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Record<string, any> };
    const f = json.fields || {};
    const roleVal = decodeFirestoreRestField(f.role);
    const approvedVal = decodeFirestoreRestField(f.is_reseller_approved);
    return {
      id: String(decodeFirestoreRestField(f.id) || verified.uid),
      name: String(decodeFirestoreRestField(f.name) || verified.name || ''),
      email: String(decodeFirestoreRestField(f.email) || verified.email).toLowerCase(),
      phone: decodeFirestoreRestField(f.phone),
      avatar: String(decodeFirestoreRestField(f.avatar) || ''),
      passwordHash: '',
      isVerifiedBuyer: decodeFirestoreRestField(f.isVerifiedBuyer) !== false,
      role: (roleVal === 'reseller' ? 'reseller' : 'customer') as UserRole,
      is_reseller_approved: Boolean(approvedVal === true),
      reseller_approved_at: decodeFirestoreRestField(f.reseller_approved_at),
      reseller_revoked_at: decodeFirestoreRestField(f.reseller_revoked_at),
      createdAt: String(decodeFirestoreRestField(f.createdAt) || new Date().toISOString()),
      updatedAt: String(decodeFirestoreRestField(f.updatedAt) || new Date().toISOString()),
    };
  } catch (err) {
    console.error('[FirebaseRest] Failed reading user profile:', err);
    return null;
  }
}
