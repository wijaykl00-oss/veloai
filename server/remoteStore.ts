/**
 * Remote persistent KV store adapter for serverless deployments (Vercel KV / Upstash Redis REST).
 * Falls back cleanly to local atomic disk persistence when no remote KV environment variables are configured.
 */

export type StorageMode = 'REMOTE_KV' | 'LOCAL_DISK' | 'EPHEMERAL_TMP';

const REMOTE_DB_KEY = process.env.BUYBITS_DB_KEY?.trim() || 'buybits:db:v1';

export interface RemoteLoadResult<T> {
  ok: boolean;
  found: boolean;
  value: T | null;
  status?: number;
  error?: string;
}

export interface RemoteSaveResult {
  ok: boolean;
  status?: number;
  error?: string;
}

let lastKvFailureAt = 0;
let lastKvErrorMessage: string | null = null;
const KV_ERROR_COOLDOWN_MS = 15_000;

export function getRemoteKvConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL?.trim() ||
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    '';
  const token =
    process.env.KV_REST_API_TOKEN?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    '';

  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

export function isRemoteKvEnabled(): boolean {
  return Boolean(getRemoteKvConfig());
}

export function getLastRemoteKvError(): string | null {
  return lastKvErrorMessage;
}

export function resetRemoteKvCooldown(): void {
  lastKvFailureAt = 0;
  lastKvErrorMessage = null;
}

export interface UpstashCommandResult<T = any> {
  ok: boolean;
  result?: T;
  status?: number;
  error?: string;
}

/**
 * Execute an arbitrary Upstash Redis REST command (e.g. ['HGET', key, field], ['HSET', key, field, val], ['HGETALL', key]).
 */
export async function executeUpstashCommand<T = any>(
  command: (string | number)[],
  options: { bypassCooldown?: boolean } = {}
): Promise<UpstashCommandResult<T>> {
  const cfg = getRemoteKvConfig();
  if (!cfg) {
    return { ok: false, error: 'Remote KV not configured' };
  }

  if (!options.bypassCooldown && lastKvFailureAt && Date.now() - lastKvFailureAt < KV_ERROR_COOLDOWN_MS) {
    return {
      ok: false,
      status: 503,
      error: lastKvErrorMessage || 'Remote KV temporarily in error cooldown',
    };
  }

  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(command),
      cache: 'no-store',
    });

    if (!res.ok) {
      const rawBody = await res.text().catch(() => '');
      const cleanBody = rawBody.replace(/\s+/g, ' ').trim().slice(0, 220);
      const errMsg = `HTTP ${res.status}${cleanBody ? `: ${cleanBody}` : ''}`;
      if (res.status === 401 || res.status === 403 || res.status === 429) {
        lastKvFailureAt = Date.now();
      }
      lastKvErrorMessage = errMsg;
      console.error(`[RemoteStore] Upstash command ${command[0]} failed (${errMsg})`);
      return { ok: false, status: res.status, error: errMsg };
    }

    lastKvFailureAt = 0;
    lastKvErrorMessage = null;
    const body = (await res.json()) as { result?: T; error?: string };
    if (body?.error) {
      lastKvErrorMessage = body.error;
      console.error(`[RemoteStore] Upstash command ${command[0]} returned error: ${body.error}`);
      return { ok: false, status: 400, error: body.error };
    }
    return { ok: true, result: body.result as T };
  } catch (err: any) {
    const errMsg = err?.message || 'Network error calling Upstash REST API';
    lastKvErrorMessage = errMsg;
    console.error(`[RemoteStore] Network error on ${command[0]}:`, errMsg);
    return { ok: false, error: errMsg };
  }
}

export async function loadRemoteDbStateDetailed<T>(): Promise<RemoteLoadResult<T>> {
  const outcome = await executeUpstashCommand<string | T | null>(['GET', REMOTE_DB_KEY]);
  if (!outcome.ok) {
    return {
      ok: false,
      found: false,
      value: null,
      status: outcome.status,
      error: outcome.error,
    };
  }

  if (outcome.result == null) {
    return { ok: true, found: false, value: null };
  }

  try {
    const parsed =
      typeof outcome.result === 'string'
        ? (JSON.parse(outcome.result) as T)
        : (outcome.result as T);
    return { ok: true, found: true, value: parsed };
  } catch (err: any) {
    console.error('[RemoteStore] Failed to parse remote DB JSON:', err?.message);
    return { ok: false, found: false, value: null, error: 'Invalid JSON in remote DB' };
  }
}

export async function saveRemoteDbStateDetailed<T>(state: T): Promise<RemoteSaveResult> {
  const serialized = JSON.stringify(state);
  const outcome = await executeUpstashCommand(['SET', REMOTE_DB_KEY, serialized], {
    bypassCooldown: true,
  });
  if (!outcome.ok) {
    return { ok: false, status: outcome.status, error: outcome.error };
  }
  return { ok: true };
}

export async function loadRemoteDbState<T>(): Promise<T | null> {
  const res = await loadRemoteDbStateDetailed<T>();
  return res.ok ? res.value : null;
}

export async function saveRemoteDbState<T>(state: T): Promise<boolean> {
  const res = await saveRemoteDbStateDetailed(state);
  return res.ok;
}
