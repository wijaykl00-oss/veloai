/**
 * Dedicated Global Cloud Persistence Adapter for User Accounts & Reseller Applications.
 *
 * Provider resolution order:
 * 1. Firebase Cloud Firestore via Firebase Admin SDK (`FIREBASE_SERVICE_ACCOUNT_JSON` or split credentials)
 * 2. Supabase PostgreSQL REST API (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`)
 * 3. Upstash Redis / Vercel KV dedicated atomic hashes (`KV_REST_API_URL` / `UPSTASH_REDIS_REST_URL`)
 * 4. Local Disk fallback (`server/db.ts`) for local development & automated tests
 */

import { ResellerApplication, UserRole } from '../src/types.js';
import { CustomerAccountRecord, db } from './db.js';
import {
  getFirebaseAdminServices,
  getFirebaseProjectId,
  isFirebaseAdminConfigured,
  getFirebaseAdminInitError,
} from './firebaseAdmin.js';
import { executeUpstashCommand, isRemoteKvEnabled } from './remoteStore.js';

export type CloudAuthProvider =
  | 'FIREBASE_FIRESTORE'
  | 'SUPABASE'
  | 'UPSTASH_KV'
  | 'LOCAL_DISK';

const KV_USERS_HASH = process.env.BUYBITS_USERS_KEY?.trim() || 'buybits:users:v1';
const KV_USERS_EMAIL_HASH =
  process.env.BUYBITS_USERS_EMAIL_KEY?.trim() || 'buybits:users_by_email:v1';
const KV_RESELLER_APPS_HASH =
  process.env.BUYBITS_RESELLER_APPS_KEY?.trim() || 'buybits:reseller_apps:v1';

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = (
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim() ||
    ''
  ).replace(/\/+$/, '');
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    '';

  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export function getActiveCloudAuthProvider(): CloudAuthProvider {
  if (isFirebaseAdminConfigured()) return 'FIREBASE_FIRESTORE';
  if (getSupabaseConfig()) return 'SUPABASE';
  // If Firebase client project is configured in production without Admin Service Account yet,
  // report FIREBASE_FIRESTORE so admin endpoints guide adding FIREBASE_SERVICE_ACCOUNT_JSON
  if (getFirebaseProjectId() && process.env.NODE_ENV !== 'test') {
    return 'FIREBASE_FIRESTORE';
  }
  if (isRemoteKvEnabled()) return 'UPSTASH_KV';
  return 'LOCAL_DISK';
}

export class CloudStorageError extends Error {
  public readonly httpStatus: number;
  public readonly provider: CloudAuthProvider;

  constructor(message: string, provider: CloudAuthProvider, httpStatus = 503) {
    super(message);
    this.name = 'CloudStorageError';
    this.provider = provider;
    this.httpStatus = httpStatus;
  }
}

function requireFirestoreAdmin() {
  const services = getFirebaseAdminServices();
  if (!services) {
    const projectId = getFirebaseProjectId() || 'buybits-xyz-app';
    const detail = getFirebaseAdminInitError();
    throw new CloudStorageError(
      detail ||
        `Firebase Admin Service Account belum ditambahkan di Environment Variables server (FIREBASE_SERVICE_ACCOUNT_JSON). Buat kunci di Firebase Console -> Project Settings (${projectId}) -> Service Accounts -> Generate new private key, lalu simpan di Vercel Environment Variables.`,
      'FIREBASE_FIRESTORE',
      503
    );
  }
  return services;
}

// ==========================================
// FIRESTORE MAPPERS
// ==========================================

function firestoreDocToUser(docId: string, data: Record<string, any>): CustomerAccountRecord {
  return {
    id: String(data.id || docId),
    name: String(data.name || ''),
    email: String(data.email || '').toLowerCase(),
    phone: data.phone || undefined,
    avatar: String(data.avatar || ''),
    passwordHash: String(data.passwordHash || ''),
    isVerifiedBuyer: data.isVerifiedBuyer !== false,
    role: (data.role === 'reseller' ? 'reseller' : 'customer') as UserRole,
    is_reseller_approved: Boolean(data.is_reseller_approved === true),
    reseller_approved_at: data.reseller_approved_at || undefined,
    reseller_revoked_at: data.reseller_revoked_at || undefined,
    createdAt: String(data.createdAt || new Date().toISOString()),
    updatedAt: String(data.updatedAt || new Date().toISOString()),
  };
}

function userToFirestoreDoc(user: CustomerAccountRecord): Record<string, any> {
  return {
    id: user.id,
    name: user.name,
    email: user.email.trim().toLowerCase(),
    phone: user.phone || null,
    avatar: user.avatar,
    isVerifiedBuyer: user.isVerifiedBuyer !== false,
    role: user.role === 'reseller' ? 'reseller' : 'customer',
    is_reseller_approved: Boolean(user.is_reseller_approved === true),
    reseller_approved_at: user.reseller_approved_at || null,
    reseller_revoked_at: user.reseller_revoked_at || null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function firestoreDocToResellerApp(
  docId: string,
  data: Record<string, any>
): ResellerApplication {
  return {
    id: String(data.id || docId),
    ticket_code: String(data.ticket_code || ''),
    user_id: String(data.user_id || ''),
    nama: String(data.nama || ''),
    email: String(data.email || '').toLowerCase(),
    nama_bank_ewallet: String(data.nama_bank_ewallet || ''),
    nama_rekening: String(data.nama_rekening || ''),
    alamat_usdt_bep20: data.alamat_usdt_bep20 || undefined,
    url_sosmed: String(data.url_sosmed || ''),
    status:
      data.status === 'approved' || data.status === 'rejected' ? data.status : 'pending',
    admin_note: data.admin_note || undefined,
    reviewed_by: data.reviewed_by || undefined,
    reviewed_at: data.reviewed_at || undefined,
    revoked_at: data.revoked_at || undefined,
    created_at: String(data.created_at || new Date().toISOString()),
  };
}

function resellerAppToFirestoreDoc(app: ResellerApplication): Record<string, any> {
  return {
    id: app.id,
    ticket_code: app.ticket_code,
    user_id: app.user_id,
    nama: app.nama,
    email: app.email.trim().toLowerCase(),
    nama_bank_ewallet: app.nama_bank_ewallet,
    nama_rekening: app.nama_rekening,
    alamat_usdt_bep20: app.alamat_usdt_bep20 || null,
    url_sosmed: app.url_sosmed,
    status: app.status,
    admin_note: app.admin_note || null,
    reviewed_by: app.reviewed_by || null,
    reviewed_at: app.reviewed_at || null,
    revoked_at: app.revoked_at || null,
    created_at: app.created_at,
  };
}

// ==========================================
// SUPABASE REST HELPERS
// ==========================================

async function supabaseRequest<T>(
  tablePath: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: any;
    prefer?: string;
  } = {}
): Promise<T> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new CloudStorageError('Supabase belum dikonfigurasi.', 'SUPABASE', 503);
  }

  const res = await fetch(`${cfg.url}/rest/v1/${tablePath}`, {
    method: options.method || 'GET',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
      ...(options.prefer ? { Prefer: options.prefer } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const clean = errText.replace(/\s+/g, ' ').trim().slice(0, 240);
    console.error(`[SupabaseStore] ${options.method || 'GET'} ${tablePath} failed (HTTP ${res.status}): ${clean}`);
    throw new CloudStorageError(
      `Gagal terhubung ke database cloud Supabase (HTTP ${res.status}).`,
      'SUPABASE',
      503
    );
  }

  if (res.status === 204) return null as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

function rowToCustomerUser(row: any): CustomerAccountRecord {
  return {
    id: String(row.id),
    name: String(row.name || ''),
    email: String(row.email || '').toLowerCase(),
    phone: row.phone || undefined,
    avatar: String(row.avatar || ''),
    passwordHash: String(row.password_hash || ''),
    isVerifiedBuyer: row.is_verified_buyer !== false,
    role: (row.role === 'reseller' ? 'reseller' : 'customer') as UserRole,
    is_reseller_approved: Boolean(row.is_reseller_approved === true),
    reseller_approved_at: row.reseller_approved_at || undefined,
    reseller_revoked_at: row.reseller_revoked_at || undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function customerUserToRow(user: CustomerAccountRecord): Record<string, any> {
  return {
    id: user.id,
    name: user.name,
    email: user.email.trim().toLowerCase(),
    phone: user.phone || null,
    avatar: user.avatar,
    password_hash: user.passwordHash,
    is_verified_buyer: user.isVerifiedBuyer !== false,
    role: user.role || 'customer',
    is_reseller_approved: Boolean(user.is_reseller_approved === true),
    reseller_approved_at: user.reseller_approved_at || null,
    reseller_revoked_at: user.reseller_revoked_at || null,
    created_at: user.createdAt,
    updated_at: user.updatedAt,
  };
}

function rowToResellerApp(row: any): ResellerApplication {
  return {
    id: String(row.id),
    ticket_code: String(row.ticket_code),
    user_id: String(row.user_id),
    nama: String(row.nama),
    email: String(row.email).toLowerCase(),
    nama_bank_ewallet: String(row.nama_bank_ewallet),
    nama_rekening: String(row.nama_rekening),
    alamat_usdt_bep20: row.alamat_usdt_bep20 || undefined,
    url_sosmed: String(row.url_sosmed),
    status: row.status === 'approved' || row.status === 'rejected' ? row.status : 'pending',
    admin_note: row.admin_note || undefined,
    reviewed_by: row.reviewed_by || undefined,
    reviewed_at: row.reviewed_at || undefined,
    revoked_at: row.revoked_at || undefined,
    created_at: String(row.created_at || new Date().toISOString()),
  };
}

function resellerAppToRow(app: ResellerApplication): Record<string, any> {
  return {
    id: app.id,
    ticket_code: app.ticket_code,
    user_id: app.user_id,
    nama: app.nama,
    email: app.email.trim().toLowerCase(),
    nama_bank_ewallet: app.nama_bank_ewallet,
    nama_rekening: app.nama_rekening,
    alamat_usdt_bep20: app.alamat_usdt_bep20 || null,
    url_sosmed: app.url_sosmed,
    status: app.status,
    admin_note: app.admin_note || null,
    reviewed_by: app.reviewed_by || null,
    reviewed_at: app.reviewed_at || null,
    revoked_at: app.revoked_at || null,
    created_at: app.created_at,
  };
}

// ==========================================
// UPSTASH REDIS HASH HELPERS
// ==========================================

function parseRedisHashPairs<T>(raw: any): T[] {
  if (!raw) return [];
  const items: T[] = [];
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const val = raw[i + 1];
      try {
        items.push(typeof val === 'string' ? JSON.parse(val) : val);
      } catch {
        // skip corrupted record
      }
    }
    return items;
  }
  if (typeof raw === 'object') {
    for (const val of Object.values(raw)) {
      try {
        items.push(typeof val === 'string' ? JSON.parse(val) : (val as T));
      } catch {
        // skip corrupted record
      }
    }
  }
  return items;
}

// ==========================================
// UNIFIED CLOUD AUTH & RESELLER STORE API
// ==========================================

export const cloudAuthStore = {
  getProvider(): CloudAuthProvider {
    return getActiveCloudAuthProvider();
  },

  async checkHealth(): Promise<{
    provider: CloudAuthProvider;
    healthy: boolean;
    adminSdkReady?: boolean;
    projectId?: string;
    error?: string;
  }> {
    const provider = getActiveCloudAuthProvider();
    if (provider === 'FIREBASE_FIRESTORE') {
      const projectId = getFirebaseProjectId();
      if (!isFirebaseAdminConfigured()) {
        return {
          provider,
          healthy: false,
          adminSdkReady: false,
          projectId,
          error:
            getFirebaseAdminInitError() ||
            'FIREBASE_SERVICE_ACCOUNT_JSON belum diset di Environment Variables (Client Firebase Auth + Firestore tetap aktif, Admin Panel butuh Service Account untuk ACC/Tolak reseller).',
        };
      }
      try {
        const { db: fsDb } = requireFirestoreAdmin();
        await fsDb.collection('users').limit(1).get();
        return { provider, healthy: true, adminSdkReady: true, projectId };
      } catch (err: any) {
        return {
          provider,
          healthy: false,
          adminSdkReady: true,
          projectId,
          error: err?.message || 'Firestore unreachable',
        };
      }
    }
    if (provider === 'SUPABASE') {
      try {
        await supabaseRequest<any[]>('users?select=id&limit=1');
        return { provider, healthy: true };
      } catch (err: any) {
        return { provider, healthy: false, error: err?.message || 'Supabase unreachable' };
      }
    }
    if (provider === 'UPSTASH_KV') {
      const ping = await executeUpstashCommand<string>(['PING'], { bypassCooldown: true });
      if (!ping.ok) {
        return { provider, healthy: false, error: ping.error };
      }
      return { provider, healthy: true };
    }
    return { provider, healthy: true };
  },

  // --- USERS ---

  async listUsers(): Promise<CustomerAccountRecord[]> {
    const provider = getActiveCloudAuthProvider();
    if (provider === 'FIREBASE_FIRESTORE') {
      const { db: fsDb } = requireFirestoreAdmin();
      const snap = await fsDb.collection('users').get();
      const list = snap.docs.map((d) => firestoreDocToUser(d.id, d.data()));
      return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    if (provider === 'SUPABASE') {
      const rows = await supabaseRequest<any[]>('users?select=*&order=created_at.desc');
      return Array.isArray(rows) ? rows.map(rowToCustomerUser) : [];
    }
    if (provider === 'UPSTASH_KV') {
      const res = await executeUpstashCommand(['HGETALL', KV_USERS_HASH], { bypassCooldown: true });
      if (!res.ok) {
        throw new CloudStorageError(
          `Database cloud Upstash KV tidak dapat diakses (${res.error}).`,
          'UPSTASH_KV',
          503
        );
      }
      const list = parseRedisHashPairs<CustomerAccountRecord>(res.result);
      return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    }
    return db.getUsers();
  },

  async getUserById(userId: string): Promise<CustomerAccountRecord | null> {
    const cleanId = (userId || '').trim();
    if (!cleanId) return null;

    const provider = getActiveCloudAuthProvider();
    if (provider === 'FIREBASE_FIRESTORE') {
      const { db: fsDb } = requireFirestoreAdmin();
      const snap = await fsDb.collection('users').doc(cleanId).get();
      return snap.exists ? firestoreDocToUser(snap.id, snap.data() || {}) : null;
    }
    if (provider === 'SUPABASE') {
      const rows = await supabaseRequest<any[]>(
        `users?id=eq.${encodeURIComponent(cleanId)}&select=*&limit=1`
      );
      return Array.isArray(rows) && rows.length > 0 ? rowToCustomerUser(rows[0]) : null;
    }
    if (provider === 'UPSTASH_KV') {
      const res = await executeUpstashCommand<string | null>(['HGET', KV_USERS_HASH, cleanId], {
        bypassCooldown: true,
      });
      if (!res.ok) {
        throw new CloudStorageError(
          `Database cloud Upstash KV tidak dapat diakses (${res.error}).`,
          'UPSTASH_KV',
          503
        );
      }
      if (!res.result) return null;
      return typeof res.result === 'string'
        ? (JSON.parse(res.result) as CustomerAccountRecord)
        : (res.result as CustomerAccountRecord);
    }
    return db.getUserById(cleanId) || null;
  },

  async getUserByEmail(email: string): Promise<CustomerAccountRecord | null> {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail) return null;

    const provider = getActiveCloudAuthProvider();
    if (provider === 'FIREBASE_FIRESTORE') {
      const { db: fsDb } = requireFirestoreAdmin();
      const snap = await fsDb
        .collection('users')
        .where('email', '==', cleanEmail)
        .limit(1)
        .get();
      if (snap.empty) return null;
      const docSnap = snap.docs[0];
      return firestoreDocToUser(docSnap.id, docSnap.data());
    }
    if (provider === 'SUPABASE') {
      const rows = await supabaseRequest<any[]>(
        `users?email=eq.${encodeURIComponent(cleanEmail)}&select=*&limit=1`
      );
      return Array.isArray(rows) && rows.length > 0 ? rowToCustomerUser(rows[0]) : null;
    }
    if (provider === 'UPSTASH_KV') {
      const idxRes = await executeUpstashCommand<string | null>(
        ['HGET', KV_USERS_EMAIL_HASH, cleanEmail],
        { bypassCooldown: true }
      );
      if (!idxRes.ok) {
        throw new CloudStorageError(
          `Database cloud Upstash KV tidak dapat diakses (${idxRes.error}).`,
          'UPSTASH_KV',
          503
        );
      }
      if (idxRes.result) {
        const byId = await this.getUserById(String(idxRes.result));
        if (byId) return byId;
      }
      const all = await this.listUsers();
      return all.find((u) => u.email.toLowerCase() === cleanEmail) || null;
    }
    return db.getUserByEmail(cleanEmail) || null;
  },

  async saveUser(user: CustomerAccountRecord): Promise<CustomerAccountRecord> {
    const normalized: CustomerAccountRecord = {
      ...user,
      email: user.email.trim().toLowerCase(),
      updatedAt: new Date().toISOString(),
    };
    const provider = getActiveCloudAuthProvider();

    if (provider === 'FIREBASE_FIRESTORE') {
      const { db: fsDb } = requireFirestoreAdmin();
      await fsDb
        .collection('users')
        .doc(normalized.id)
        .set(userToFirestoreDoc(normalized), { merge: true });
      return normalized;
    }

    if (provider === 'SUPABASE') {
      const rows = await supabaseRequest<any[]>('users?on_conflict=id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=representation',
        body: customerUserToRow(normalized),
      });
      return Array.isArray(rows) && rows.length > 0 ? rowToCustomerUser(rows[0]) : normalized;
    }

    if (provider === 'UPSTASH_KV') {
      const saveUserRes = await executeUpstashCommand(
        ['HSET', KV_USERS_HASH, normalized.id, JSON.stringify(normalized)],
        { bypassCooldown: true }
      );
      if (!saveUserRes.ok) {
        throw new CloudStorageError(
          `Gagal menyimpan akun ke database cloud (${saveUserRes.error}).`,
          'UPSTASH_KV',
          503
        );
      }
      const saveIdxRes = await executeUpstashCommand(
        ['HSET', KV_USERS_EMAIL_HASH, normalized.email, normalized.id],
        { bypassCooldown: true }
      );
      if (!saveIdxRes.ok) {
        throw new CloudStorageError(
          `Gagal menyimpan indeks email akun ke database cloud (${saveIdxRes.error}).`,
          'UPSTASH_KV',
          503
        );
      }
      db.saveUser(normalized);
      return normalized;
    }

    return db.saveUser(normalized);
  },

  async setUserResellerStatus(
    userId: string,
    approved: boolean
  ): Promise<CustomerAccountRecord | null> {
    const existing = await this.getUserById(userId);
    if (!existing) return null;
    const now = new Date().toISOString();
    const updated: CustomerAccountRecord = {
      ...existing,
      role: approved ? 'reseller' : 'customer',
      is_reseller_approved: approved,
      reseller_approved_at: approved ? now : existing.reseller_approved_at,
      reseller_revoked_at: approved ? undefined : now,
      updatedAt: now,
    };
    return this.saveUser(updated);
  },

  // --- RESELLER APPLICATIONS ---

  async listResellerApplications(): Promise<ResellerApplication[]> {
    const provider = getActiveCloudAuthProvider();
    if (provider === 'FIREBASE_FIRESTORE') {
      const { db: fsDb } = requireFirestoreAdmin();
      const snap = await fsDb.collection('reseller_applications').get();
      const list = snap.docs.map((d) => firestoreDocToResellerApp(d.id, d.data()));
      return list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    }
    if (provider === 'SUPABASE') {
      const rows = await supabaseRequest<any[]>(
        'reseller_applications?select=*&order=created_at.desc'
      );
      return Array.isArray(rows) ? rows.map(rowToResellerApp) : [];
    }
    if (provider === 'UPSTASH_KV') {
      const res = await executeUpstashCommand(['HGETALL', KV_RESELLER_APPS_HASH], {
        bypassCooldown: true,
      });
      if (!res.ok) {
        throw new CloudStorageError(
          `Database cloud Upstash KV tidak dapat diakses (${res.error}).`,
          'UPSTASH_KV',
          503
        );
      }
      const list = parseRedisHashPairs<ResellerApplication>(res.result);
      return list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    }
    return db.getResellerApplications();
  },

  async listResellerApplicationsByUserId(userId: string): Promise<ResellerApplication[]> {
    const cleanId = (userId || '').trim();
    if (!cleanId) return [];

    const provider = getActiveCloudAuthProvider();
    if (provider === 'FIREBASE_FIRESTORE') {
      const { db: fsDb } = requireFirestoreAdmin();
      const snap = await fsDb
        .collection('reseller_applications')
        .where('user_id', '==', cleanId)
        .get();
      const list = snap.docs.map((d) => firestoreDocToResellerApp(d.id, d.data()));
      return list.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    }
    if (provider === 'SUPABASE') {
      const rows = await supabaseRequest<any[]>(
        `reseller_applications?user_id=eq.${encodeURIComponent(cleanId)}&select=*&order=created_at.desc`
      );
      return Array.isArray(rows) ? rows.map(rowToResellerApp) : [];
    }
    const all = await this.listResellerApplications();
    return all.filter((a) => a.user_id === cleanId);
  },

  async getResellerApplicationById(idOrTicket: string): Promise<ResellerApplication | null> {
    const clean = (idOrTicket || '').trim();
    if (!clean) return null;

    const provider = getActiveCloudAuthProvider();
    if (provider === 'FIREBASE_FIRESTORE') {
      const { db: fsDb } = requireFirestoreAdmin();
      const direct = await fsDb.collection('reseller_applications').doc(clean).get();
      if (direct.exists) {
        return firestoreDocToResellerApp(direct.id, direct.data() || {});
      }
      const byTicket = await fsDb
        .collection('reseller_applications')
        .where('ticket_code', '==', clean.toUpperCase())
        .limit(1)
        .get();
      if (!byTicket.empty) {
        const d = byTicket.docs[0];
        return firestoreDocToResellerApp(d.id, d.data());
      }
      return null;
    }
    if (provider === 'SUPABASE') {
      const byId = await supabaseRequest<any[]>(
        `reseller_applications?id=eq.${encodeURIComponent(clean)}&select=*&limit=1`
      );
      if (Array.isArray(byId) && byId.length > 0) return rowToResellerApp(byId[0]);

      const byTicket = await supabaseRequest<any[]>(
        `reseller_applications?ticket_code=eq.${encodeURIComponent(clean.toUpperCase())}&select=*&limit=1`
      );
      return Array.isArray(byTicket) && byTicket.length > 0 ? rowToResellerApp(byTicket[0]) : null;
    }

    const all = await this.listResellerApplications();
    const cleanLower = clean.toLowerCase();
    return (
      all.find(
        (a) => a.id.toLowerCase() === cleanLower || a.ticket_code.toLowerCase() === cleanLower
      ) || null
    );
  },

  async saveResellerApplication(app: ResellerApplication): Promise<ResellerApplication> {
    const provider = getActiveCloudAuthProvider();
    if (provider === 'FIREBASE_FIRESTORE') {
      const { db: fsDb } = requireFirestoreAdmin();
      await fsDb
        .collection('reseller_applications')
        .doc(app.id)
        .set(resellerAppToFirestoreDoc(app), { merge: true });
      return app;
    }
    if (provider === 'SUPABASE') {
      const rows = await supabaseRequest<any[]>('reseller_applications?on_conflict=id', {
        method: 'POST',
        prefer: 'resolution=merge-duplicates,return=representation',
        body: resellerAppToRow(app),
      });
      return Array.isArray(rows) && rows.length > 0 ? rowToResellerApp(rows[0]) : app;
    }
    if (provider === 'UPSTASH_KV') {
      const saveRes = await executeUpstashCommand(
        ['HSET', KV_RESELLER_APPS_HASH, app.id, JSON.stringify(app)],
        { bypassCooldown: true }
      );
      if (!saveRes.ok) {
        throw new CloudStorageError(
          `Gagal menyimpan pengajuan reseller ke database cloud (${saveRes.error}).`,
          'UPSTASH_KV',
          503
        );
      }
      db.saveResellerApplication(app);
      return app;
    }
    return db.saveResellerApplication(app);
  },
};
