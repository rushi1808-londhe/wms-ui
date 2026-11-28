/**
 * The one HTTP client. Adds the bearer token, refreshes once on 401, and reports 401/403 globally.
 *
 * Token strategy: the access token lives only in memory; the refresh token lives in sessionStorage so a
 * page reload keeps the session but closing the tab ends it. The backend checks permissions on every call,
 * so nothing here is a security boundary.
 */

/** Accepts the API root or the /api prefix ("http://host:8000" or "http://host:8000/api"). */
export const normalizeApiBase = (raw: string) => {
  const base = raw.trim().replace(/\/+$/, '');
  return base.endsWith('/api') ? base : `${base}/api`;
};
const API_BASE = normalizeApiBase((import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://127.0.0.1:8000');

const REFRESH_KEY = 'wms.refresh';
let accessToken: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;

type Handlers = { onUnauthorized: () => void; onForbidden: (message: string) => void };
let handlers: Handlers = { onUnauthorized: () => {}, onForbidden: () => {} };
export const setHttpHandlers = (next: Handlers) => { handlers = next; };

export const tokenStore = {
  set(access: string, refresh?: string) {
    accessToken = access;
    if (refresh) sessionStorage.setItem(REFRESH_KEY, refresh);
  },
  refresh: () => sessionStorage.getItem(REFRESH_KEY),
  clear() {
    accessToken = null;
    sessionStorage.removeItem(REFRESH_KEY);
  },
};

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly status: number;
  readonly errors: FieldErrors;
  constructor(status: number, message: string, errors: FieldErrors = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

type Query = Record<string, string | number | boolean | null | undefined>;
/** quiet: background polling; does not show the global loader. */
interface RequestOptions { method?: string; body?: unknown; query?: Query; auth?: boolean; quiet?: boolean }

function buildUrl(path: string, query?: Query): string {
  const url = new URL(API_BASE + path);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') url.searchParams.set(key, String(value));
  });
  return url.toString();
}

async function send(path: string, { method = 'GET', body, query, auth = true }: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  try {
    return await fetch(buildUrl(path, query), {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }
}

/** Exchange the stored refresh token for a new pair. Concurrent callers share one request. */
export function refreshSession(): Promise<boolean> {
  const refresh = tokenStore.refresh();
  if (!refresh) return Promise.resolve(false);
  refreshInFlight ??= (async () => {
    try {
      const response = await send('/auth/refresh/', { method: 'POST', body: { refresh }, auth: false });
      if (!response.ok) return false;
      const data = (await response.json()) as { access: string; refresh?: string };
      tokenStore.set(data.access, data.refresh);
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

async function toError(response: Response): Promise<ApiError> {
  let detail = `Request failed (${response.status}).`;
  let errors: FieldErrors = {};
  try {
    const data = (await response.json()) as { detail?: string; errors?: FieldErrors };
    if (data.detail) detail = data.detail;
    if (data.errors) errors = data.errors;
  } catch { /* non-JSON error body: keep the generic message */ }
  return new ApiError(response.status, detail, errors);
}

// Number of API calls in flight, for the global loader (design.md §10).
let pending = 0;
const pendingListeners = new Set<() => void>();
const setPending = (delta: number) => { pending += delta; pendingListeners.forEach((fn) => fn()); };
export const pendingRequests = {
  subscribe: (fn: () => void) => { pendingListeners.add(fn); return () => { pendingListeners.delete(fn); }; },
  count: () => pending,
};

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (options.quiet) return request<T>(path, options);
  setPending(1);
  try {
    return await request<T>(path, options);
  } finally {
    setPending(-1);
  }
}

async function request<T>(path: string, options: RequestOptions): Promise<T> {
  let response = await send(path, options);
  if (response.status === 401 && options.auth !== false) {
    if (await refreshSession()) {
      response = await send(path, options);
    }
    if (response.status === 401) {
      tokenStore.clear();
      handlers.onUnauthorized();
      throw await toError(response);
    }
  }
  if (!response.ok) {
    const error = await toError(response);
    if (response.status === 403) handlers.onForbidden(error.message);
    throw error;
  }
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError(response.status, 'The server sent an unexpected response.');
  }
}
