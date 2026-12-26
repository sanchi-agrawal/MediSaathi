// Central HTTP client for the existing FastAPI backend.
//
// Auth: the backend sets an HttpOnly cookie on login. React Native's fetch on
// Android stores and resends cookies automatically (native cookie jar), so we
// never read or store the token ourselves. All requests, including file
// uploads, must go through fetch so the cookie is attached.

import { ACTION_HEADER, API_BASE_URL, API_ORIGIN } from '@/config';
import { ApiError } from './errors';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  /** JSON-serialisable body, or bytes (Uint8Array) / a Blob for raw file uploads. */
  body?: unknown;
  /** Extra headers, e.g. Content-Type for a file upload. */
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_TIMEOUT_MS = 30_000;

type UnauthorizedListener = () => void;
let onUnauthorized: UnauthorizedListener | null = null;
/** The auth layer registers here to return the user to sign-in on any 401. */
export function setUnauthorizedListener(listener: UnauthorizedListener | null) {
  onUnauthorized = listener;
}

/** Raw file bodies: bytes (what the app sends) or a Blob. Anything else is sent as JSON. */
function isRawBody(value: unknown): value is Uint8Array | ArrayBuffer | Blob {
  return (
    value instanceof ArrayBuffer ||
    ArrayBuffer.isView(value) ||
    (typeof Blob !== 'undefined' && value instanceof Blob)
  );
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    // Required by the backend's CSRF boundary on every mutation; harmless on GET.
    Origin: API_ORIGIN,
    [ACTION_HEADER.name]: ACTION_HEADER.value,
    ...options.headers,
  };

  let payload: BodyInit | undefined;
  if (isRawBody(body)) {
    payload = body as BodyInit;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  // Our own timeout, combined with any caller-provided abort signal.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromCaller = () => controller.abort();
  signal?.addEventListener('abort', abortFromCaller);

  let response: Response;
  try {
    response = await fetch(API_BASE_URL + path, {
      method,
      headers,
      body: payload,
      credentials: 'include',
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) throw new ApiError('timeout', 'The request timed out.');
    if (signal?.aborted) throw error; // caller cancelled: let them handle it
    throw new ApiError('network_error', 'Could not reach the server.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abortFromCaller);
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    // Render answers cold starts and redeploys with non-JSON gateway pages.
    if ([502, 503, 504].includes(response.status)) {
      throw new ApiError('server_waking', 'The server is starting up.', response.status);
    }
    throw new ApiError('invalid_response', 'The server did not return JSON.', response.status);
  }

  if (!response.ok) {
    const detail = (data as { detail?: { category?: unknown; message?: unknown } } | null)?.detail;
    const category =
      typeof detail?.category === 'string'
        ? detail.category
        : response.status === 429
          ? 'rate_limited'
          : response.status === 401
            ? 'session_expired'
            : 'api_error';
    const message = typeof detail?.message === 'string' ? detail.message : 'The request failed.';
    if (response.status === 401 && category === 'session_expired') onUnauthorized?.();
    throw new ApiError(response.status === 429 ? 'rate_limited' : category, message, response.status);
  }

  return data as T;
}
