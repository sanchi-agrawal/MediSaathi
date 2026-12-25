// One error type for every API failure, with a stable `category` the UI can
// branch on. Backend errors arrive as {"detail": {"category", "message"}}.

export type ApiErrorCategory =
  | 'network_error' // no connection / DNS / TLS
  | 'timeout' // request took too long
  | 'server_waking' // Render cold start or redeploy (502/503/504 HTML)
  | 'rate_limited' // 429 from the auth throttle
  | 'session_expired' // 401: sign in again
  | 'invalid_credentials'
  | 'email_exists'
  | 'origin_rejected' // 403: app Origin not allow-listed on the server
  | 'workspace_expired' // the server forgot the prescription (30 min / restart)
  | 'invalid_response'
  | (string & {}); // any other backend category, passed through

export class ApiError extends Error {
  constructor(
    public readonly category: ApiErrorCategory,
    message: string,
    public readonly status = 0,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// Plain-language messages for categories the user can act on. Backend
// messages are kept for everything else because they are already user-facing.
const FRIENDLY: Partial<Record<string, string>> = {
  network_error: 'No connection to MediSaathi. Check your internet and try again.',
  timeout: 'The server took too long to respond. Please try again.',
  server_waking: 'The MediSaathi server is starting up. This can take up to a minute.',
  rate_limited:
    'Too many sign-in attempts. The server has paused sign-ins for a short while. Please wait up to 15 minutes, then try again.',
  session_expired: 'Your session has ended. Please sign in again.',
  invalid_credentials:
    'Email or password is incorrect. If you signed up earlier, the demo server may have restarted and cleared accounts: try signing up again.',
  origin_rejected: 'This app version is not allowed by the server (origin rejected). Check the app configuration.',
  workspace_expired:
    'Your uploaded prescription is no longer on the server. The server keeps it for at most 30 minutes. Please upload it again.',
  invalid_response: 'The server sent an unexpected response. Please try again.',
};

export function userMessage(error: unknown): string {
  if (error instanceof ApiError) return FRIENDLY[error.category] ?? error.message;
  return 'Something went wrong. Please try again.';
}
