// Server readiness. Render's free tier sleeps when idle; the first request
// after sleep took ~44 s when measured, so we poll patiently instead of failing.

import { apiRequest } from './client';
import { ApiError } from './errors';

export interface Health {
  status: 'ok';
  gemini_configured: boolean;
  scopes: string[];
  storage: string;
}

function parseHealth(value: unknown): Health {
  const v = value as Partial<Health> | null;
  if (!v || v.status !== 'ok' || typeof v.gemini_configured !== 'boolean' || !Array.isArray(v.scopes)) {
    throw new ApiError('invalid_response', 'Unexpected health response.');
  }
  return { status: 'ok', gemini_configured: v.gemini_configured, scopes: v.scopes, storage: String(v.storage ?? '') };
}

export async function getHealth(timeoutMs = 20_000): Promise<Health> {
  return parseHealth(await apiRequest('/api/health', { timeoutMs }));
}

const RETRYABLE = new Set(['timeout', 'server_waking', 'network_error']);

/**
 * Poll /api/health until the server answers or `totalMs` passes.
 * `onWaiting` fires once the first attempt fails, so the UI can say "waking up".
 */
export async function waitForServer(options: { totalMs?: number; onWaiting?: () => void; signal?: AbortSignal } = {}) {
  const { totalMs = 120_000, onWaiting, signal } = options;
  const deadline = Date.now() + totalMs;
  let notified = false;
  for (;;) {
    try {
      return await getHealth(Math.min(30_000, Math.max(5_000, deadline - Date.now())));
    } catch (error) {
      const retryable = error instanceof ApiError && RETRYABLE.has(error.category);
      if (!retryable || Date.now() + 3_000 > deadline || signal?.aborted) throw error;
      if (!notified) {
        notified = true;
        onWaiting?.();
      }
      await new Promise((resolve) => setTimeout(resolve, 3_000));
    }
  }
}

/**
 * Proves the server accepts this app's write headers without changing
 * anything: POST /api/session with no login must be refused as "sign in"
 * (401), not as "origin rejected" (403).
 */
export async function checkWriteAccess(): Promise<'accepted' | 'origin_rejected'> {
  try {
    await apiRequest('/api/session', { method: 'POST' });
    return 'accepted'; // only possible when already signed in
  } catch (error) {
    if (error instanceof ApiError && error.category === 'session_expired') return 'accepted';
    if (error instanceof ApiError && error.category === 'origin_rejected') return 'origin_rejected';
    throw error;
  }
}
