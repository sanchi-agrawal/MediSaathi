# MediSaathi Mobile (Android, Expo)

A native Android app for the existing MediSaathi FastAPI backend. Scan a
prescription, check what the AI read, add the medicines to a planner, and get
a reminder for each dose. The web app (`../frontend`) and the backend
(`../api`) are unchanged. Gemini runs only on the server; the app holds no API
keys.

> Reminder and information tool, not medical advice. Use fictional data in this demo.

## 1. Run it on your phone (Expo Go)

1. Install **Expo Go** from the Play Store. Put the phone and PC on the same Wi-Fi.
2. In PowerShell:

   ```powershell
   cd C:\Users\ASHTAMI\MediSaathi-Mobile\mobile
   npm install
   npx expo start
   ```

3. Scan the QR code with Expo Go. If the phone can't connect (for example on school or office Wi-Fi), run `npx expo start --tunnel` instead.

Expo Go is fine for development, but it can't grant exact alarm timing. Use the APK (section 2) to test reminders properly.

## 2. Build and install the APK

The full steps are in [docs/APK.md](docs/APK.md), with a device test checklist. In short (you run these with your own Expo account):

```powershell
cd C:\Users\ASHTAMI\MediSaathi-Mobile\mobile
npx eas-cli@latest login                                     # once
npx eas-cli@latest init                                      # once; commit the app.json change
npx eas-cli@latest build --platform android --profile preview
```

Open the build link on the phone, download the `.apk`, and install it. You may need to allow your browser to install unknown apps.

## 3. Configuration

The defaults point at the deployed backend. Both values are public (they are compiled into the app), so never put a secret in them.

| Variable | Purpose | Default |
| --- | --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | FastAPI base URL | `https://medisaathi-9vah.onrender.com` |
| `EXPO_PUBLIC_API_ORIGIN` | `Origin` header the backend allow-lists for writes | `https://medi-saathi-6vpk.vercel.app` |

- **For local development:** copy `.env.example` to `.env`.
- **For APK builds:** the values are set in `eas.json` under `build.preview.env`.

## 4. Checks

```powershell
npx tsc --noEmit     # types
npx expo lint        # lint
npm test             # unit tests: scheduling, reminder text, phone makers, link allow-list
```

## 5. What the app does

**Account**
- Sign up, sign in and sign out use the backend's account endpoints. The session is an HttpOnly cookie kept by Android's cookie store; the app never reads or stores the token.
- The account (name, email, id; no password) is remembered on the phone. The app opens straight to the tabs, and the planner and reminders work even when the server is asleep or unreachable.
- When the server session ends, only the screens that need the server ask you to **Sign in again**. If the demo server has lost the account, that screen can create it again with the same email, and your plans are kept.
- **Sign out** forgets the account on this phone and cancels its reminders. Plans stay on the phone and come back when you sign in with the same email.

**Scan and review**
- Take or choose a photo. It is resized to a JPEG of at most 2400 px and uploaded with `fetch`, so the cookie is sent. The AI then reads the medicines and directions.
- Review each medicine, see why it is flagged, correct it, and confirm with an explicit tick.
- If the server has forgotten the prescription (30-minute limit or restart), the app says so and asks you to upload again.

**Planner and reminders**
- **From a confirmed prescription:** name, strength and duration are copied, labelled "From your prescription", and must each be ticked as correct. The written pattern (for example "1-0-1") is shown verbatim and never turned into doses or times. You choose the dose, unit, times and start date.
- **Your own medicines:** you can also add a medicine yourself, and edit or delete any plan.
- **One notification per dose:**
  - Each dose gets its own dated notification.
  - Up to 400 doses are scheduled, in time order, and never past a course's last day.
  - If not everything fits, a single notification after the last scheduled dose asks you to open the app.
  - Each medicine shows "Reminders scheduled until …".
- **When reminders are re-planned:** whenever plans change, and when you come back to the app after a time-zone change or after 30 minutes.
- **Permissions:** the Android 13+ notification permission and the exact-timing permission ("Alarms & reminders") are requested from the planner.
- **Battery savers:** on Xiaomi/Redmi/POCO, Samsung, OnePlus, Oppo, Realme and Vivo/iQOO phones, the planner shows short battery-saver and autostart steps.
- **Lock-screen privacy:** **Hide medicine names on the lock screen** is on by default. Reminders then say "Time for your medicine", and the planner's "Due in the last 2 hours" card shows which medicine and dose.

**Extras (existing endpoints only; each needs the server)**
- **Medicine information:** only for confirmed medicines. The app shows the server's reviewed sections and source links. If the server reports `identity_uncertain`, the app says so and shows nothing else.
- **Expiry checker:**
  - Strip photo → resize → upload → read → review → confirm.
  - The expired / not expired by date / unclear status comes from the server; the app never works out a date itself.
- **Medicine prices:**
  - Provisional, historical pharmacy listings, clearly labelled, in the server's order.
  - There is no ranking or "cheapest". Links open only on the allowed pharmacy sites (1mg, PharmEasy, Apollo).

## 6. Three-minute demo script

**Before you start (about 5 minutes ahead):**
- Open the app so the server wakes up. Home should show **Connected**.
- Sign up a fresh fictional account. Accounts on the demo server can disappear when it restarts.
- In the planner, allow notifications and exact timing.
- Show `api/smoke/fictional_demo.png` on a laptop screen.
- Optionally, show a fictional strip image too.

| Time | Do | Say |
| --- | --- | --- |
| 0:00 | Open the app on Home. | "MediSaathi turns a prescription into reminders. Everything stays reviewable." |
| 0:15 | **Scan** → Take a photo of the laptop screen → **Read prescription**. | "The photo is resized and sent to our server. Gemini runs there, never on the phone." |
| 0:45 | On **Review**, point out a flag, correct one field, tick, **Confirm**. | "The AI can misread handwriting, so nothing is used until a person confirms it." |
| 1:20 | **Add medicines to planner** → **Add** on a medicine. | "Name, strength and duration come from the prescription, labelled and ticked. The '1-0-1' stays as written; we never guess times." |
| 1:40 | Enter the dose, add a time 1 minute ahead, start **Today**, tick, **Add to planner**. | "One reminder per dose, never past the end of the course. Here's how far ahead they're scheduled." |
| 2:15 | Lock the phone and wait for the reminder. | "On the lock screen it just says 'Time for your medicine'. Names are hidden by default." |
| 2:35 | Unlock, tap the reminder: the planner opens on **Due in the last 2 hours**. | "The details are inside the app." |
| 2:45 | Optional: Review → **Medicine information** → Cetirizine, or Home → **Medicine prices**. | "General information from reviewed sources, not advice." Or: "Prices are labelled provisional and historical. We don't rank them." |

**If something goes wrong:**
- **The server is waking:** the app says so, and the planner still works.
- **Sign-in fails:** use **Create the account again**.
- **Medicine information:** the backend's reference list is small. "Dolo" is reported as identity not confirmed, which is a correct safety result rather than an error. Cetirizine and Omeprazole show full information. If the first request fails, tap **Try again**.

## 7. How the app talks to the backend

- `src/api/client.ts` is the single `fetch` wrapper. It:
  - adds the `Origin` and `X-MediSaathi-Action: review` headers the backend requires on writes;
  - sends cookies and applies timeouts;
  - maps failures to `ApiError` categories, including 429 and Render cold starts.
- `src/api/health.ts` waits patiently for a cold start (40 to 45 s measured).
- `src/state/auth.tsx` keeps the account on the phone separate from the server session. `components/ServerStatusCard.tsx` (`NeedsServer`) gates the screens that need the server.
- Plans and reminders live only on the phone: `src/state/planner.tsx`, `src/lib/planner.ts`, `src/lib/reminders.ts`.

## 8. Known limitations

**Demo backend**
- **Prescriptions and strip photos:** the server keeps them in memory for at most 30 minutes and loses them when it restarts.
- **Accounts:** they live on Render's temporary disk and can disappear when the server restarts or sleeps.
- **Sign-in throttle:** it may see one shared proxy address for everyone, so all users could share 30 sign-in attempts per 15 minutes. This hasn't been verified. The app shows a clear message on 429.
- **Cold start:** about 45 s after the server has been idle.

**Medicine information**
- **Coverage:** the server's reference list covers only paracetamol, cetirizine, omeprazole and the documented Dolo 650 tablet. Everything else is reported as identity not confirmed.
- **Gemini failures:** in testing, the server's Gemini step failed once (`provider_error`), right after a cold start. A later retry succeeded. The app shows a clear message and a **Try again** button.
- **Language:** the app requests English only.

**Prices**
- The 30 listed medicines cover Delhi and Gurgaon only. They are provisional historical records, not live prices.

**Reminders**
- **Open the app regularly:** reminders are scheduled up to 400 ahead, so open the app before the "scheduled until" date.
- **Force stop:** Android deletes all scheduled alarms until the app is opened again.
- **Time-zone changes:** a change while the app is closed takes effect only when it's next opened.
- **Expo Go:** it can't grant exact timing, so reminders there may be a few minutes late.
- **Battery savers:** some phones' battery savers can still delay reminders. Follow the in-app steps.
- **Hidden names stay hidden:** with names hidden, the notification itself stays generic even after unlocking. expo-notifications can't attach a separate lock-screen version, so the detail is shown in the app.

**Data**
- Plans exist only on this phone. Uninstalling the app or clearing its data deletes them, and they are not backed up or synced.

**Not included**
- iOS (untested).
- PDF or DOCX prescriptions (JPEG/PNG only).
- Resolving review flags.
- Editing directions.
- Hindi in the app.
