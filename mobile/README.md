# MediSaathi Mobile (Android, Expo)

Native Android client for the existing MediSaathi FastAPI backend. The web app
(`../frontend`) and backend (`../api`) are unchanged.

## Run on your phone (Expo Go)

1. Install **Expo Go** from the Play Store. The phone and PC must be on the same Wi-Fi.
2. In PowerShell:

   ```powershell
   cd C:\Users\ASHTAMI\MediSaathi-Mobile\mobile
   npm install
   npx expo start
   ```

3. Scan the QR code with Expo Go. If the phone can't connect (school/office Wi-Fi), use `npx expo start --tunnel`.

## Configuration

Defaults point at the deployed backend. To override, copy `.env.example` to
`.env`. Both values are public (they are compiled into the app), so never put
an API key there. Gemini stays on the server.

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | FastAPI base URL (Render) |
| `EXPO_PUBLIC_API_ORIGIN` | Origin header the backend allow-lists for writes (`MEDISAATHI_ORIGINS`) |

## Checks

```powershell
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
```

## What works now (Phase 2)

- Sign up, sign in, sign out. The sign-in is kept between launches by Android's cookie store. Profile shows whether this launch was restored automatically.
- Scan: take or choose a photo. It is resized to a JPEG of at most 2400 px, uploaded, then the AI reads the medicines and directions.
- Review: edit each medicine, see why it is flagged, then confirm with an explicit acknowledgement.
- If the server has forgotten the prescription (30-minute limit or restart), the app says so and asks you to upload again.
- A 429 (too many sign-in attempts) disables the sign-in button for 60 seconds with a clear message.

## How it talks to the backend

- `src/api/client.ts`: one `fetch` wrapper. It adds the `Origin` and `X-MediSaathi-Action: review` headers the backend requires on writes, applies timeouts, and maps failures to `ApiError` categories.
- Sign-in uses the backend's HttpOnly cookie. Android's native cookie store keeps it; the app never reads or stores the token.
- `src/api/health.ts`: waits patiently for Render cold starts (about 40 s measured).

## Known limitations (demo backend)

- Prescriptions are held in server memory for at most 30 minutes after the workspace is created, and are lost on a server restart.
- Accounts live in SQLite on Render's temporary disk and may disappear when the server restarts or sleeps. Sign up again if login fails before a demo.
- Medicine prices from the backend are provisional historical listings, not live prices.
