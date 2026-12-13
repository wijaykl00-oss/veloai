import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { ResellerApplication, User, UserRole } from '../types';
import {
  firebaseAuth,
  firestoreDb,
  isFirebaseClientConfigured,
} from '../lib/firebase';

const USER_TOKEN_STORAGE_KEY = 'buybits_user_session_token';
const USER_CACHE_STORAGE_KEY = 'aistore_user';

export function getStoredUserToken(): string | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
  try {
    return localStorage.getItem(USER_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredUserToken(token: string | null): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    if (token) {
      localStorage.setItem(USER_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(USER_TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearStoredUserSession(): void {
  setStoredUserToken(null);
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(USER_CACHE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

export function getUserAuthHeaders(): Record<string, string> {
  const token = getStoredUserToken();
  return token ? { 'X-User-Token': token } : {};
}

/**
 * Returns fresh Firebase Auth ID Token header (`X-Firebase-Token`) when logged in via Firebase,
 * or legacy `X-User-Token` fallback when running without Firebase client config.
 */
export async function getUserAuthHeadersAsync(): Promise<Record<string, string>> {
  if (isFirebaseClientConfigured && firebaseAuth?.currentUser) {
    try {
      const idToken = await firebaseAuth.currentUser.getIdToken();
      if (idToken) {
        return { 'X-Firebase-Token': idToken };
      }
    } catch {
      // ignore token refresh failure
    }
  }
  return getUserAuthHeaders();
}

function mapFirebaseAuthError(err: any): string {
  const code = String(err?.code || '');
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/weak-password':
      return 'Password terlalu lemah. Gunakan minimal 6 karakter.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email atau password tidak sesuai. Jika belum punya akun, silakan daftar terlebih dahulu.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan login. Tunggu beberapa saat lalu coba lagi.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
    default:
      return err?.message || 'Autentikasi gagal. Silakan coba lagi.';
  }
}

function buildAvatarUrl(seed: string): string {
  return `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(seed || 'member')}`;
}

function firestoreDataToUser(uid: string, fallbackEmail: string, data?: Record<string, any>): User {
  const cleanEmail = String(data?.email || fallbackEmail || '').toLowerCase();
  const displayName =
    String(data?.name || '').trim() || cleanEmail.split('@')[0] || 'Member BuyBits';
  const role: UserRole = data?.role === 'reseller' ? 'reseller' : 'customer';
  const isApproved = Boolean(data?.is_reseller_approved === true);

  return {
    id: String(data?.id || uid),
    name: displayName,
    email: cleanEmail,
    phone: data?.phone || undefined,
    avatar: String(data?.avatar || buildAvatarUrl(displayName || cleanEmail)),
    isVerifiedBuyer: data?.isVerifiedBuyer !== false,
    role,
    is_reseller_approved: isApproved,
    reseller_approved_at: data?.reseller_approved_at || undefined,
  };
}

async function ensureUserProfileInFirestore(
  fbUser: FirebaseUser,
  overrides?: { name?: string; phone?: string }
): Promise<User> {
  if (!firestoreDb) {
    throw new Error('Cloud Firestore belum diinisialisasi.');
  }

  const userRef = doc(firestoreDb, 'users', fbUser.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    return firestoreDataToUser(fbUser.uid, fbUser.email || '', snap.data());
  }

  const now = new Date().toISOString();
  const cleanEmail = (fbUser.email || '').trim().toLowerCase();
  const cleanName =
    (overrides?.name || fbUser.displayName || cleanEmail.split('@')[0] || 'Member BuyBits')
      .trim()
      .slice(0, 100);
  const cleanPhone = overrides?.phone?.trim().slice(0, 40) || null;
  const avatar = fbUser.photoURL || buildAvatarUrl(cleanName || cleanEmail);

  const profilePayload = {
    id: fbUser.uid,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    avatar,
    isVerifiedBuyer: true,
    role: 'customer' as const,
    is_reseller_approved: false,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(userRef, profilePayload);
  return firestoreDataToUser(fbUser.uid, cleanEmail, profilePayload);
}

function generateResellerTicketCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `RSL-${code}`;
}

export async function registerCustomerAccount(params: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<{ user: User; token: string }> {
  if (isFirebaseClientConfigured && firebaseAuth && firestoreDb) {
    try {
      const cleanName = params.name.trim();
      const cleanEmail = params.email.trim().toLowerCase();
      if (cleanName.length < 2) {
        throw new Error('Nama lengkap minimal 2 karakter.');
      }
      if (params.password.length < 6) {
        throw new Error('Password minimal 6 karakter.');
      }

      const cred = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, params.password);
      try {
        await updateProfile(cred.user, { displayName: cleanName });
      } catch {
        // non-fatal display name sync
      }

      const user = await ensureUserProfileInFirestore(cred.user, {
        name: cleanName,
        phone: params.phone,
      });
      const token = await cred.user.getIdToken();
      return { user, token };
    } catch (err: any) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }

  // Legacy backend fallback (used only when Firebase client env vars are absent)
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success || !data.user) {
    throw new Error(data.error || 'Pendaftaran akun gagal.');
  }
  if (data.token) {
    setStoredUserToken(data.token);
  }
  return { user: data.user as User, token: data.token || '' };
}

export async function loginCustomerAccount(params: {
  email: string;
  password: string;
}): Promise<{ user: User; token: string }> {
  if (isFirebaseClientConfigured && firebaseAuth && firestoreDb) {
    try {
      const cleanEmail = params.email.trim().toLowerCase();
      const cred = await signInWithEmailAndPassword(firebaseAuth, cleanEmail, params.password);
      const user = await ensureUserProfileInFirestore(cred.user);
      const token = await cred.user.getIdToken();
      return { user, token };
    } catch (err: any) {
      throw new Error(mapFirebaseAuthError(err));
    }
  }

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success || !data.user) {
    throw new Error(data.error || 'Email atau password tidak sesuai.');
  }
  if (data.token) {
    setStoredUserToken(data.token);
  }
  return { user: data.user as User, token: data.token || '' };
}

/**
 * Live real-time listener for Firebase Auth + Firestore `users/{uid}` profile.
 * Immediately syncs login, logout, and Admin ACC / Revoke changes across all devices without reload.
 */
export function subscribeCustomerSession(onUserChange: (user: User | null) => void): () => void {
  if (isFirebaseClientConfigured && firebaseAuth && firestoreDb) {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(firebaseAuth, (fbUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!fbUser) {
        clearStoredUserSession();
        onUserChange(null);
        return;
      }

      const userRef = doc(firestoreDb, 'users', fbUser.uid);
      unsubProfile = onSnapshot(
        userRef,
        (snap) => {
          if (snap.exists()) {
            onUserChange(firestoreDataToUser(fbUser.uid, fbUser.email || '', snap.data()));
          } else {
            void ensureUserProfileInFirestore(fbUser)
              .then((created) => onUserChange(created))
              .catch(() =>
                onUserChange(firestoreDataToUser(fbUser.uid, fbUser.email || '', undefined))
              );
          }
        },
        () => {
          // On transient listener error, fallback to basic unprivileged user until reconnected
          onUserChange(firestoreDataToUser(fbUser.uid, fbUser.email || '', undefined));
        }
      );
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubAuth();
    };
  }

  // Fallback polling for non-Firebase environments
  void fetchCurrentCustomerSession().then(onUserChange);
  return () => {};
}

export async function fetchCurrentCustomerSession(): Promise<User | null> {
  if (isFirebaseClientConfigured && firebaseAuth && firestoreDb) {
    const fbUser = firebaseAuth.currentUser;
    if (!fbUser) return null;
    try {
      return await ensureUserProfileInFirestore(fbUser);
    } catch {
      return firestoreDataToUser(fbUser.uid, fbUser.email || '', undefined);
    }
  }

  try {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      headers: getUserAuthHeaders(),
      credentials: 'include',
      cache: 'no-store',
    });
    if (res.status === 401 || res.status === 403) {
      clearStoredUserSession();
      return null;
    }
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (data?.success && data.user) {
      return data.user as User;
    }
    return null;
  } catch {
    return null;
  }
}

export async function logoutCustomerSession(): Promise<void> {
  if (isFirebaseClientConfigured && firebaseAuth) {
    try {
      await signOut(firebaseAuth);
    } catch {
      // ignore signOut errors
    }
  }
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: getUserAuthHeaders(),
      credentials: 'include',
    });
  } catch {
    // ignore network error on logout
  }
  clearStoredUserSession();
}

export async function fetchMyResellerApplications(): Promise<{
  user: User;
  applications: ResellerApplication[];
}> {
  if (isFirebaseClientConfigured && firebaseAuth && firestoreDb) {
    const fbUser = firebaseAuth.currentUser;
    if (!fbUser) {
      throw new Error('Silakan login terlebih dahulu.');
    }

    const user = await ensureUserProfileInFirestore(fbUser);
    const appsRef = collection(firestoreDb, 'reseller_applications');
    let snap;
    try {
      const q = query(
        appsRef,
        where('user_id', '==', fbUser.uid),
        orderBy('created_at', 'desc')
      );
      snap = await getDocs(q);
    } catch {
      // Fallback without orderBy if composite index is still building
      const qSimple = query(appsRef, where('user_id', '==', fbUser.uid));
      snap = await getDocs(qSimple);
    }

    const applications: ResellerApplication[] = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          ticket_code: String(data.ticket_code || ''),
          user_id: String(data.user_id || fbUser.uid),
          nama: String(data.nama || ''),
          email: String(data.email || user.email),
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
          user_is_reseller_approved: Boolean(user.is_reseller_approved),
          user_role: user.role,
        };
      })
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

    return { user, applications };
  }

  const res = await fetch('/api/reseller/applications/me', {
    method: 'GET',
    headers: getUserAuthHeaders(),
    credentials: 'include',
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Gagal memuat riwayat pengajuan reseller.');
  }
  return {
    user: data.user as User,
    applications: Array.isArray(data.applications)
      ? (data.applications as ResellerApplication[])
      : [],
  };
}

export async function submitResellerApplication(payload: {
  nama: string;
  nama_bank_ewallet: string;
  nama_rekening: string;
  alamat_usdt_bep20?: string;
  url_sosmed: string;
}): Promise<ResellerApplication> {
  if (isFirebaseClientConfigured && firebaseAuth && firestoreDb) {
    const fbUser = firebaseAuth.currentUser;
    if (!fbUser || !fbUser.email) {
      throw new Error('Silakan login terlebih dahulu untuk mengajukan pendaftaran reseller.');
    }

    const user = await ensureUserProfileInFirestore(fbUser);
    if (user.is_reseller_approved) {
      throw new Error('Akun Anda sudah terdaftar dan aktif sebagai Reseller resmi BuyBits.');
    }

    // Check existing pending application for this user
    const existingSnap = await getDocs(
      query(collection(firestoreDb, 'reseller_applications'), where('user_id', '==', fbUser.uid))
    );
    const pendingDoc = existingSnap.docs.find((d) => d.data()?.status === 'pending');
    if (pendingDoc) {
      const code = pendingDoc.data()?.ticket_code || '';
      throw new Error(
        `Anda sudah memiliki pengajuan aktif (${code}) yang sedang menunggu ACC Admin.`
      );
    }

    const nama = payload.nama.trim().slice(0, 100);
    const nama_bank_ewallet = payload.nama_bank_ewallet.trim().slice(0, 80);
    const nama_rekening = payload.nama_rekening.trim().slice(0, 100);
    const alamat_usdt_bep20 = payload.alamat_usdt_bep20?.trim().slice(0, 120) || null;
    const url_sosmed = payload.url_sosmed.trim().slice(0, 240);

    if (nama.length < 2) throw new Error('Nama lengkap minimal 2 karakter.');
    if (nama_bank_ewallet.length < 2) throw new Error('Nama Bank / E-Wallet wajib diisi.');
    if (nama_rekening.length < 2) throw new Error('Nama Rekening wajib diisi.');
    if (url_sosmed.length < 4) throw new Error('URL Sosial Media / Toko wajib diisi.');

    const now = new Date().toISOString();
    const id = `rsl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const ticket_code = generateResellerTicketCode();

    // Matches the strict 11-field whitelist in firestore.rules
    const docData = {
      id,
      ticket_code,
      user_id: fbUser.uid,
      nama,
      email: fbUser.email.trim().toLowerCase(),
      nama_bank_ewallet,
      nama_rekening,
      alamat_usdt_bep20,
      url_sosmed,
      status: 'pending' as const,
      created_at: now,
    };

    await setDoc(doc(firestoreDb, 'reseller_applications', id), docData);

    return {
      ...docData,
      alamat_usdt_bep20: alamat_usdt_bep20 || undefined,
    };
  }

  const res = await fetch('/api/reseller/applications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getUserAuthHeaders(),
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success || !data.application) {
    throw new Error(data.error || 'Gagal mengirim pendaftaran reseller.');
  }
  return data.application as ResellerApplication;
}
