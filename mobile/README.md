# MediSaathi Mobile (Android, Expo)

A native Android app for the existing MediSaathi FastAPI backend. It has the
same look, sections and wording as the website in `../frontend`, in English and
Hindi. It also adds what a phone needs: camera capture, dose reminders, and a
planner that works offline.

Scan a prescription, check what the AI read, confirm it, add the medicines to
the planner, and get a reminder for each dose. The website and the backend
(`../api`) are unchanged. Gemini runs only on the server, and the app holds no
API keys.

> Reminder and information tool, not medical advice. Use fictional data in this demo.

Side-by-side screenshots of every website page and the matching app screen are
in [docs/parity/](docs/parity/README.md).

## 1. Run it on your phone (Expo Go)

1. Install **Expo Go** from the Play Store, and put the phone and PC on the same Wi-Fi.
2. In PowerShell:

   ```powershell
   cd C:\Users\ASHTAMI\MediSaathi-Mobile\mobile
   npm install
   npx expo start
   ```

3. Scan the QR code with Expo Go. If the phone can't connect (for example on school or office Wi-Fi), run `npx expo start --tunnel` instead.

Expo Go is fine for development, but it can't grant exact alarm timing. Use the APK (section 2) to test reminders properly.

### Or on the Android emulator

The Android SDK on this PC has an emulator called `Medium_Phone_API_36.1`. Start it from Android Studio's Device Manager, then:

```powershell
cd C:\Users\ASHTAMI\MediSaathi-Mobile\mobile
npx expo start --android
```

The first run installs Expo Go on the emulator. To pick a test image in the app, copy it into the emulator's gallery first:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" push ..\api\smoke\fictional_demo.png /sdcard/Pictures/
```

## 2. Build and install the APK

The full steps are in [docs/APK.md](docs/APK.md), with a device test checklist. In short (you run these with your own Expo account):

```powershell
cd C:\Users\ASHTAMI\MediSaathi-Mobile\mobile
npx eas-cli@latest login                                     # once
npx eas-cli@latest init                                      # once (already done; app.json has the project id)
npx eas-cli@latest build --platform android --profile preview
```

Open the build link on the phone, download the `.apk`, and install it. You may need to allow your browser to install unknown apps.

**Rebuild after pulling these changes.** The 3D anatomy model uses a new native module (`expo-gl`). An APK built before it was added doesn't include it.

## 3. Configuration

The defaults point at the deployed backend. Both values are public (they are compiled into the app), so never put a secret in them.

| Variable | Purpose | Default |
| --- | --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | FastAPI base URL | `https://medisaathi-9vah.onrender.com` |
| `EXPO_PUBLIC_API_ORIGIN` | `Origin` header the backend allow-lists for writes | `https://medi-saathi-6vpk.vercel.app` |

- **For local development:** copy `.env.example` to `.env`.
- **For APK builds:** the values are set in `eas.json` under `build.preview.env`.

## 4. Checks and scripts

```powershell
npx tsc --noEmit          # types
npx expo lint             # lint
npm test                  # unit tests: scheduling, calendar, reminder text, phone makers, link allow-list
npm run hindi-coverage    # lists on-screen strings that have no Hindi translation
npm run sync-web          # re-copies the website's design tokens, Hindi dictionaries and anatomy settings
```

**Keeping in step with the website.** `npm run sync-web` copies these from `../frontend`, read-only:
- the colours from `theme-tokens.css` into `src/web/tokens.generated.ts`;
- the 13 `*Hindi.ts` dictionaries into `src/web/i18n/`;
- `anatomyAppearance.ts` and the model credits.

Run it after the website's styles, wording or translations change, then run the checks. The anatomy models are converted separately; see [assets/models/README.md](assets/models/README.md).

## 5. What the app does

**Same look and language as the website**
- **Look:** the same colours (dark "Midnight navy and coral" and light "White and purple"), Inter and Noto Sans Devanagari fonts, lucide icons, panels, badges, notices and buttons.
- **Navigation:** the website's sidebar becomes four tabs: **Overview**, **Analysis**, **Schedule** and **More**. **More** holds My medicines, Strip Expiry, Medicine pricing and Settings.
- **Language:** the English/Hindi switch in the header changes every screen. It uses the website's own Hindi dictionaries, plus `src/i18n/mobileHindi.ts` for text that exists only in the app. Medical text from the prescription and from sources is never translated.
- **Anatomy:** the welcome page has the website's interactive 3D anatomy model: the same models, organs, colours and lighting. Drag sideways to turn it; tap an organ or its button to select it. If the model can't load, the website's simple outline is shown instead.

**Account**
- Sign up, sign in and sign out use the backend's account endpoints. The session is an HttpOnly cookie kept by Android's cookie store; the app never reads or stores the token. On the Android emulator, the sign-in survived a force stop of Expo Go.
- The account (name, email, id; no password) is remembered on the phone. The app opens straight to the tabs, and the planner and reminders work even when the server is asleep or unreachable.
- When the server session ends, only the screens that need the server ask you to **Sign in again**. If the demo server has lost the account, that screen can create it again with the same email, and your plans are kept.
- **Sign out** forgets the account on this phone and cancels its reminders. Plans stay on the phone and come back when you sign in with the same email.
- **Settings** (under **More**) covers profile name, appearance, language, reminders, password change, clearing the server workspace, and deleting the account. Deleting the account also removes this phone's plans and reminders.

**Analysis and review**
- Take or choose a photo. It is resized to a JPEG of at most 2400 px, and its bytes are uploaded with `fetch`, so the cookie is sent. The AI then reads the medicines and dosage instructions; you choose which sections.
- Review all ten fields of each medicine against the original OCR text. Confidence and the review flag are shown read-only, as on the website. Save and confirm with an explicit tick.
- After confirming, **Understanding, in your words** explains the confirmed text in English, Hindi or Hinglish, and each medicine links to **Medicine information**.
- If the server has forgotten the prescription (30-minute limit or restart), the app says so and asks you to upload again.

**Planner and reminders (Schedule tab)**
- **From a confirmed prescription:** name, strength and duration are copied, labelled "From your prescription", and must each be ticked as correct. The written pattern (for example "1-0-1") is shown exactly as written and never turned into doses or times. You choose the dose, unit, times and start date, then **Generate Schedule**.
- **Your own medicines:** you can also add a medicine yourself, and edit or delete any plan. The calendar and daily list match the website's planner.
- **One notification per dose:**
  - Each dose gets its own dated notification.
  - Up to 400 doses are scheduled, in time order, and never past a course's last day.
  - If not everything fits, a single notification after the last scheduled dose asks you to open the app.
  - Each medicine shows when its reminders are scheduled until.
- **When reminders are re-planned:** whenever plans change, and when you come back to the app after a time-zone change or after 30 minutes.
- **Permissions:** the Android 13+ notification permission and the exact-timing permission ("Alarms & reminders") are requested from the planner. **Send a test reminder** checks that notifications arrive.
- **Battery savers:** on Xiaomi/Redmi/POCO, Samsung, OnePlus, Oppo, Realme and Vivo/iQOO phones, the planner shows short battery-saver and autostart steps, with buttons for the settings Android lets apps open.
- **Lock-screen privacy:** **Hide medicine names on the lock screen** is on by default. Reminders then say "Time for your medicine", and the planner's "Due in the last 2 hours" card shows which medicine and dose.

**Extras (existing endpoints only; each needs the server)**
- **My medicines:** the current server workspace and the website's candidate matching, which is identification only and not a substitution.
- **Medicine information:** only for confirmed medicines, in English or Hindi. The app shows the server's sections and source links as returned. If the server reports `identity_uncertain`, the app says so and shows nothing else.
- **Strip Expiry:**
  - Strip photo → resize → upload → read → review → confirm.
  - The status (expired / not expired by date / unclear) is exactly what the server returns; the app never works out a date itself.
- **Medicine pricing:**
  - The website's provisional, historical pharmacy listings, clearly labelled, with the same filters.
  - There is no sorting, ranking or "cheapest", because the server reports comparisons as disabled. Links open only on the allowed pharmacy sites (1mg, PharmEasy, Apollo).

## 6. Three-minute demo script

See [docs/DEMO-DAY.md](docs/DEMO-DAY.md) for keeping the server awake and the full 10-minute checklist.

**Before you start (about 5 minutes ahead):**
- Open the app so the server wakes up. **Overview** should show **Connected to MediSaathi**.
- Sign up a fresh fictional account. Accounts on the demo server can disappear when it restarts.
- On **Schedule**, allow notifications (and exact timing in the APK). Tap **Send a test reminder** once.
- Show `docs/demo/fictional_rx_written_dose.png` on a laptop screen. It writes each dose ("1 tablet twice daily"), so the planner can pre-fill the dose too. `api/smoke/fictional_demo.png` ("1 - 0 - 1") also works, but you type the dose.

| Time | Do | Say |
| --- | --- | --- |
| 0:00 | Show the welcome page; turn the anatomy model and tap an organ. Switch to **हिंदी** and back. | "MediSaathi is the same product as our website, now native on Android, in English and Hindi." |
| 0:20 | **Analysis** → **Take photo** of the laptop screen → **Analyze Prescription with AI**. | "The photo is resized and sent to our server. Gemini runs there, never on the phone." |
| 0:50 | On **Review extracted medicines**, point out a flag. Under each medicine, pick its line in **Direction for this medicine**. Tick the review box, **Confirm medicines**. | "The AI reads medicines and directions separately and can misread handwriting, so a person links them and confirms everything." |
| 1:20 | **Add medicines to planner** → **Add a medicine** on Dolo 650. | "Name, strength, dose and duration come from the prescription, each labelled and ticked, and the reader's flag stays visible. The written direction stays as written; we never guess times." |
| 1:40 | Tick each value, **Add Time** 1 minute ahead, **Today**, **Generate Schedule**. | "One reminder per dose, never past the end of the course. Here's the next dose, and how far ahead they're scheduled." |
| 2:15 | Lock the phone and wait for the reminder. | "On the lock screen it just says 'Time for your medicine'. Names are hidden by default." |
| 2:35 | Unlock, tap the reminder: **Schedule** opens on **Due in the last 2 hours**. | "The details are inside the app." |
| 2:45 | Optional: **More** → **Strip Expiry** or **Medicine pricing**. | "Expiry status comes straight from the server. Prices are labelled provisional and historical, and we don't rank them." |

**If something goes wrong:**
- **The server is waking:** the app says so, and the planner still works.
- **Sign-in fails:** use **Create the account again**.
- **Medicine information:** the backend's reference list is small. "Dolo" is reported as identity not confirmed, which is a correct safety result rather than an error. Cetirizine and Omeprazole show full information. If the first request fails, tap **Try again**.

## 7. How the app talks to the backend

- `src/api/client.ts` is the single `fetch` wrapper. It:
  - adds the `Origin` and `X-MediSaathi-Action: review` headers the backend requires on writes;
  - sends cookies and applies timeouts;
  - sends uploads as raw bytes;
  - maps failures to `ApiError` categories, including 429 and Render cold starts.
- `src/api/health.ts` waits patiently for a cold start (33 to 45 s measured).
- `src/state/auth.tsx` keeps the account on the phone separate from the server session. `components/ServerStatusCard.tsx` (`NeedsServer`) gates the screens that need the server.
- Plans and reminders live only on the phone: `src/state/planner.tsx`, `src/lib/planner.ts`, `src/lib/reminders.ts`.

## 8. Known limitations

**Demo backend**
- **Prescriptions and strip photos:** the server keeps them in memory for at most 30 minutes and loses them when it restarts.
- **Accounts:** they live on Render's temporary disk and can disappear when the server restarts or sleeps.
- **Sign-in throttle:** it may see one shared proxy address for everyone, so all users could share 30 sign-in attempts per 15 minutes. This hasn't been verified. The app shows a clear message on 429.
- **Cold start:** about 35 to 45 s after the server has been idle.

**Medicine information**
- **Coverage:** the server's reference list covers only paracetamol, cetirizine, omeprazole and the documented Dolo 650 tablet. Everything else is reported as identity not confirmed.
- **Gemini failures:** in testing, the server's Gemini step failed once (`provider_error`), right after a cold start. A later retry succeeded. The app shows a clear message and a **Try again** button.

**Reminders**
- **Open the app regularly:** reminders are scheduled up to 400 ahead, so open the app before the "scheduled until" date.
- **Force stop:** Android deletes all scheduled alarms until the app is opened again.
- **Time-zone changes:** a change while the app is closed takes effect only when it's next opened.
- **Expo Go:** it can't grant exact timing, so reminders there may be a few minutes late. On the emulator, one arrived about a minute late. Expo Go also refuses the app's own "Medicine reminders" channel, so reminders there use Expo's default channel. The APK should create its own channel, but this hasn't been checked on a device.
- **Battery savers:** some phones' battery savers can still delay reminders. Follow the in-app steps.
- **Hidden names stay hidden:** with names hidden, the notification itself stays generic even after unlocking. expo-notifications can't attach a separate lock-screen version, so the detail is shown in the app.
- **Reminder text is English:** notification text isn't translated yet.

**Anatomy model**
- **Speed:** it adds about 9.6 MB of models and 2.4 MB of JavaScript (three.js) to the app. It draws only while moving. It was checked only on the emulator's software graphics, so speed on a mid-range phone is untested.
- **Lighting:** there's no studio reflection map (expo-gl can't run that part), so the skin looks slightly bluer than on the website.

**Language**
- **Dates:** dates and times are formatted in English even in Hindi mode.

**Data**
- Plans exist only on this phone. Uninstalling the app or clearing its data deletes them, and they are not backed up or synced.

**Not included**
- iOS (untested).
- PDF or DOCX prescriptions (JPEG/PNG only).
- Resolving review flags, and editing or confirming dosage instructions (they're shown read-only).
- The website's search box, price sorting, named schedule slots and schedule-to-prescription links.
