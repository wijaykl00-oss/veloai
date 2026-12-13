import { ResellerApplication, User } from '../types';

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

export async function registerCustomerAccount(params: {
  name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<{ user: User; token: string }> {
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

export async function fetchCurrentCustomerSession(): Promise<User | null> {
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
    applications: Array.isArray(data.applications) ? (data.applications as ResellerApplication[]) : [],
  };
}

export async function submitResellerApplication(payload: {
  nama: string;
  nama_bank_ewallet: string;
  nama_rekening: string;
  alamat_usdt_bep20?: string;
  url_sosmed: string;
}): Promise<ResellerApplication> {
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
