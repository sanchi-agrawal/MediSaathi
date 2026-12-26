// Local-account endpoints (api/local_auth.py). The session token lives only in
// the HttpOnly cookie that Android's native cookie store keeps for us; the app
// never reads or stores it.
import { apiRequest } from './client';
import { ApiError } from './errors';

export interface User {
  id: string;
  full_name: string;
  email: string;
  /** Unix seconds when the server session ends (8 hours after sign-in). */
  expires_at: number;
  /** Unix seconds; returned by /me and /profile. */
  created_at?: number;
}

function parseUser(value: unknown): User {
  const u = (value as { user?: Partial<User> } | null)?.user;
  if (!u || typeof u.id !== 'string' || typeof u.full_name !== 'string' || typeof u.email !== 'string' || !Number.isFinite(u.expires_at)) {
    throw new ApiError('invalid_response', 'Invalid account response.');
  }
  return {
    id: u.id,
    full_name: u.full_name,
    email: u.email,
    expires_at: u.expires_at as number,
    ...(Number.isFinite(u.created_at) ? { created_at: u.created_at as number } : {}),
  };
}

// Same rules as the backend's pydantic models, so most mistakes are caught
// before spending one of the shared sign-in attempts.
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 128;

/** Current user, or null when not signed in. */
export async function fetchMe(): Promise<User | null> {
  try {
    return parseUser(await apiRequest('/api/local-auth/me'));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function login(email: string, password: string): Promise<User> {
  return parseUser(await apiRequest('/api/local-auth/login', { method: 'POST', body: { email: email.trim(), password } }));
}

export async function signup(fullName: string, email: string, password: string): Promise<User> {
  return parseUser(
    await apiRequest('/api/local-auth/signup', {
      method: 'POST',
      body: { full_name: fullName.trim(), email: email.trim(), password },
    }),
  );
}

export async function logout(timeoutMs?: number): Promise<void> {
  await apiRequest('/api/local-auth/logout', { method: 'POST', body: {}, timeoutMs });
}

// Settings (same endpoints and checks as the website's lib/localAccounts.ts).
async function checked(path: string, body: unknown, flag: string): Promise<void> {
  const r = await apiRequest<Record<string, unknown>>(`/api/local-auth/${path}`, { method: 'POST', body });
  if (
    r?.[flag] !== true ||
    (['password_changed', 'account_deleted'].includes(flag) && r.signed_out !== true) ||
    (flag === 'account_deleted' && r.medical_archives_deleted !== false)
  ) {
    throw new ApiError('invalid_response', 'Invalid settings response.');
  }
}

export async function updateName(fullName: string): Promise<User> {
  return parseUser(await apiRequest('/api/local-auth/profile', { method: 'POST', body: { full_name: fullName } }));
}
export const changePassword = (current_password: string, new_password: string) =>
  checked('change-password', { current_password, new_password }, 'password_changed');
export const deleteAccount = (current_password: string) => checked('delete-account', { current_password, confirm: true }, 'account_deleted');
export const clearWorkspace = () => checked('clear-workspace', { confirm: true }, 'workspace_cleared');
