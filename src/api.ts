const BASE = __API_BASE_URL__.replace(/\/+$/, '');
const TOKEN_KEY = 'wms_token';

export const tokenStore = {
  get(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set(token: string) {
    try { localStorage.setItem(TOKEN_KEY, token); } catch { /* storage unavailable */ }
  },
  clear() {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage unavailable */ }
  },
};

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;
  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

// The API uses two error shapes (decision D23):
//   {detail, field?}            from service/permission errors
//   {fieldName: [messages...]}  from DRF validation errors
function parseError(status: number, data: unknown): ApiError {
  const fallback = `Request failed (${status}).`;
  if (!data || typeof data !== 'object') return new ApiError(status, fallback);
  const body = data as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  let message = '';

  if (typeof body.detail === 'string') {
    message = body.detail;
    if (typeof body.field === 'string') fieldErrors[body.field] = body.detail;
  } else {
    for (const [key, value] of Object.entries(body)) {
      const text = Array.isArray(value) ? value.filter((v) => typeof v === 'string').join(' ') : '';
      if (!text) continue;
      if (key === 'non_field_errors') message = text;
      else fieldErrors[key] = text;
    }
    if (!message) message = Object.values(fieldErrors)[0] || fallback;
  }
  return new ApiError(status, message, fieldErrors);
}

interface Options {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  auth?: boolean; // default true; login sends no token
}

export async function api<T>(path: string, { method = 'GET', body, auth = true }: Options = {}): Promise<T> {
  const token = auth ? tokenStore.get() : null;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Token ${token}`;

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return undefined as T;

  let data: unknown = null;
  try { data = await res.json(); } catch { /* non-JSON body */ }

  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.(); // session expired or access removed
    throw parseError(res.status, data);
  }
  return data as T;
}