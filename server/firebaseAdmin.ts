/**
 * Zero-Dependency Server-Side Firebase Auth Verifier & Cloud Firestore REST v1 Admin Client.
 *
 * Uses pure Node.js `crypto` + native `fetch` (avoids `firebase-admin` -> `jwks-rsa` -> `jose`
 * ERR_REQUIRE_ESM crashes on Vercel serverless runtimes).
 *
 * Supports:
 * 1. Service Account OAuth2 (`FIREBASE_SERVICE_ACCOUNT_JSON` raw/base64 JSON OR
 *    `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`) for full
 *    admin read/write access to Cloud Firestore (`users`, `reseller_applications`).
 * 2. Cryptographic RS256 Firebase ID Token verification against Google's official x509 public
 *    certificates (`securetoken@system.gserviceaccount.com`) + Firestore REST read for checkout
 *    anti-bypass reseller discount validation.
 */

import crypto from 'crypto';
import { CustomerAccountRecord } from './db.js';
import { UserRole } from '../src/types.js';

const GOOGLE_SECURETOKEN_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const GOOGLE_OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const FIRESTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';

interface CachedCerts {
  certs: Record<string, string>;
  expiresAt: number;
}

interface CachedAccessToken {
  accessToken: string;
  expiresAt: number;
}

export interface ServiceAccountCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

let cachedCerts: CachedCerts | null = null;
let cachedAccessToken: CachedAccessToken | null = null;
let adminInitError: string | null = null;

export function getFirebaseProjectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    ''
  );
}

export function parseServiceAccountFromEnv(): ServiceAccountCredentials | null {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf-8');
      const parsed = JSON.parse(decoded);
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        adminInitError = null;
        return {
          projectId: String(parsed.project_id),
          clientEmail: String(parsed.client_email),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
        };
      }
      adminInitError =
        'FIREBASE_SERVICE_ACCOUNT_JSON tidak lengkap (harus memiliki project_id, client_email, private_key).';
    } catch (err: any) {
      adminInitError = `FIREBASE_SERVICE_ACCOUNT_JSON tidak valid: ${err?.message || 'parse error'}`;
      console.error('[FirebaseAdmin]', adminInitError);
    }
  }

  const projectId = getFirebaseProjectId();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim() || '';
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (projectId && clientEmail && privateKey) {
    adminInitError = null;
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

// ==========================================
// GOOGLE SERVICE ACCOUNT OAUTH2 ACCESS TOKEN (JWT RS256)
// ==========================================

export async function getFirestoreAdminAccessToken(): Promise<{
  accessToken: string;
  projectId: string;
}> {
  const sa = parseServiceAccountFromEnv();
  if (!sa) {
    const projectId = getFirebaseProjectId() || 'buybits-xyz-app';
    throw new Error(
      adminInitError ||
        `Firebase Admin Service Account belum ditambahkan di Environment Variables server (FIREBASE_SERVICE_ACCOUNT_JSON). Buat kunci di Firebase Console -> Project Settings (${projectId}) -> Service Accounts -> Generate new private key, lalu simpan di Vercel Environment Variables.`
    );
  }

  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt) {
    return { accessToken: cachedAccessToken.accessToken, projectId: sa.projectId };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claimSet = Buffer.from(
    JSON.stringify({
      iss: sa.clientEmail,
      scope: FIRESTORE_SCOPE,
      aud: GOOGLE_OAUTH_TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    })
  ).toString('base64url');

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  signer.end();
  const signature = signer.sign(sa.privateKey).toString('base64url');
  const assertion = `${unsignedJwt}.${signature}`;

  const tokenRes = await fetch(GOOGLE_OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    cache: 'no-store',
  });

  if (!tokenRes.ok) {
    const errText = await tokenRes.text().catch(() => '');
    throw new Error(
      `Gagal mendapatkan token Google Service Account (HTTP ${tokenRes.status}): ${errText.slice(0, 180)}`
    );
  }

  const tokenJson = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  if (!tokenJson.access_token) {
    throw new Error('Respons OAuth Google tidak menyertakan access_token.');
  }

  const ttlMs = Math.max(60, (Number(tokenJson.expires_in) || 3600) - 120) * 1000;
  cachedAccessToken = {
    accessToken: tokenJson.access_token,
    expiresAt: Date.now() + ttlMs,
  };

  return { accessToken: tokenJson.access_token, projectId: sa.projectId };
}

// ==========================================
// CLOUD FIRESTORE REST API v1 VALUE CODECS
// ==========================================

export function encodeFirestoreValue(value: any): Record<string, any> {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(encodeFirestoreValue) } };
  }
  if (typeof value === 'object') {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function encodeFirestoreFields(obj: Record<string, any>): Record<string, any> {
  const fields: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = encodeFirestoreValue(v);
    }
  }
  return fields;
}

export function decodeFirestoreValue(field: any): any {
  if (!field || typeof field !== 'object') return undefined;
  if ('stringValue' in field) return field.stringValue;
  if ('booleanValue' in field) return field.booleanValue;
  if ('integerValue' in field) return Number(field.integerValue);
  if ('doubleValue' in field) return Number(field.doubleValue);
  if ('nullValue' in field) return undefined;
  if ('timestampValue' in field) return field.timestampValue;
  if ('arrayValue' in field) {
    const vals = field.arrayValue?.values;
    return Array.isArray(vals) ? vals.map(decodeFirestoreValue) : [];
  }
  if ('mapValue' in field) {
    return decodeFirestoreDocumentFields(field.mapValue?.fields);
  }
  return undefined;
}

export function decodeFirestoreDocumentFields(
  fields?: Record<string, any>
): Record<string, any> {
  const out: Record<string, any> = {};
  if (!fields || typeof fields !== 'object') return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

export function extractDocIdFromFirestoreName(name?: string): string {
  if (!name) return '';
  const parts = name.split('/');
  return parts[parts.length - 1] || '';
}

// ==========================================
// FIRESTORE ADMIN REST OPERATIONS
// ==========================================

function firestoreBaseUrl(projectId: string): string {
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents`;
}

export async function firestoreAdminGetDoc(
  collectionName: string,
  docId: string
): Promise<{ id: string; data: Record<string, any> } | null> {
  const { accessToken, projectId } = await getFirestoreAdminAccessToken();
  const url = `${firestoreBaseUrl(projectId)}/${encodeURIComponent(
    collectionName
  )}/${encodeURIComponent(docId)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore GET ${collectionName}/${docId} gagal (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }
  const json = (await res.json()) as { name?: string; fields?: Record<string, any> };
  return {
    id: extractDocIdFromFirestoreName(json.name) || docId,
    data: decodeFirestoreDocumentFields(json.fields),
  };
}

export async function firestoreAdminListCollection(
  collectionName: string,
  pageSize = 300
): Promise<Array<{ id: string; data: Record<string, any> }>> {
  const { accessToken, projectId } = await getFirestoreAdminAccessToken();
  const results: Array<{ id: string; data: Record<string, any> }> = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({ pageSize: String(pageSize) });
    if (pageToken) params.set('pageToken', pageToken);
    const url = `${firestoreBaseUrl(projectId)}/${encodeURIComponent(
      collectionName
    )}?${params.toString()}`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
    if (res.status === 404) return [];
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Firestore LIST ${collectionName} gagal (HTTP ${res.status}): ${errText.slice(0, 180)}`);
    }

    const json = (await res.json()) as {
      documents?: Array<{ name?: string; fields?: Record<string, any> }>;
      nextPageToken?: string;
    };
    if (Array.isArray(json.documents)) {
      for (const d of json.documents) {
        results.push({
          id: extractDocIdFromFirestoreName(d.name),
          data: decodeFirestoreDocumentFields(d.fields),
        });
      }
    }
    pageToken = json.nextPageToken;
  } while (pageToken && results.length < 1000);

  return results;
}

export async function firestoreAdminQueryEquals(
  collectionName: string,
  fieldPath: string,
  value: string,
  limitCount = 50
): Promise<Array<{ id: string; data: Record<string, any> }>> {
  const { accessToken, projectId } = await getFirestoreAdminAccessToken();
  const url = `${firestoreBaseUrl(projectId)}:runQuery`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: collectionName }],
        where: {
          fieldFilter: {
            field: { fieldPath },
            op: 'EQUAL',
            value: { stringValue: value },
          },
        },
        limit: limitCount,
      },
    }),
    cache: 'no-store',
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore QUERY ${collectionName} gagal (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }

  const rows = (await res.json()) as Array<{
    document?: { name?: string; fields?: Record<string, any> };
  }>;
  if (!Array.isArray(rows)) return [];
  const results: Array<{ id: string; data: Record<string, any> }> = [];
  for (const row of rows) {
    if (row.document) {
      results.push({
        id: extractDocIdFromFirestoreName(row.document.name),
        data: decodeFirestoreDocumentFields(row.document.fields),
      });
    }
  }
  return results;
}

export async function firestoreAdminSetDoc(
  collectionName: string,
  docId: string,
  data: Record<string, any>
): Promise<void> {
  const { accessToken, projectId } = await getFirestoreAdminAccessToken();
  const fields = encodeFirestoreFields(data);
  const fieldPaths = Object.keys(fields);
  const params = new URLSearchParams();
  for (const fp of fieldPaths) {
    params.append('updateMask.fieldPaths', fp);
  }
  const url = `${firestoreBaseUrl(projectId)}/${encodeURIComponent(
    collectionName
  )}/${encodeURIComponent(docId)}?${params.toString()}`;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
    cache: 'no-store',
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Firestore SET ${collectionName}/${docId} gagal (HTTP ${res.status}): ${errText.slice(0, 180)}`);
  }
}

// ==========================================
// GOOGLE PUBLIC X509 RS256 FIREBASE ID TOKEN VERIFIER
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
  const parts = trimmed.split('.');
  if (parts.length !== 3) return null;

  const projectId = getFirebaseProjectId();
  if (!projectId) return null;

  try {
    const [encodedHeader, encodedPayload, encodedSig] = parts;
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

/**
 * Verifies a Firebase ID Token cryptographically AND fetches the live `users/{uid}` document
 * from Cloud Firestore (using Admin OAuth2 if configured, or caller's verified ID Token).
 */
export async function verifyFirebaseTokenAndFetchUser(
  idToken: string
): Promise<CustomerAccountRecord | null> {
  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified) return null;

  if (isFirebaseAdminConfigured()) {
    try {
      const docSnap = await firestoreAdminGetDoc('users', verified.uid);
      if (!docSnap) {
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
      const d = docSnap.data;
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
      // Fall through to caller-token REST lookup
    }
  }

  const projectId = getFirebaseProjectId();
  if (!projectId) return null;
  try {
    const url = `${firestoreBaseUrl(projectId)}/users/${encodeURIComponent(verified.uid)}`;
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
    const d = decodeFirestoreDocumentFields(json.fields);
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
    console.error('[FirebaseRest] Failed reading user profile:', err);
    return null;
  }
}
