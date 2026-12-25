// Public app configuration. EXPO_PUBLIC_* values are inlined at build time,
// so they must be read with the full literal name and must never be secrets.

const DEFAULT_API_BASE_URL = 'https://medisaathi-9vah.onrender.com';
const DEFAULT_API_ORIGIN = 'https://medi-saathi-6vpk.vercel.app';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, '');

// The backend accepts mutations only with an exact allow-listed Origin plus
// the X-MediSaathi-Action header (a browser CSRF guard). A native app sends no
// Origin by itself, so we send the configured one explicitly.
export const API_ORIGIN = (process.env.EXPO_PUBLIC_API_ORIGIN || DEFAULT_API_ORIGIN).replace(/\/+$/, '');

export const ACTION_HEADER = { name: 'X-MediSaathi-Action', value: 'review' } as const;
