# MediSaathi

**AI-assisted prescription understanding and medicine reminders, in English and Hindi.**
A hackathon project. Use fictional data only. It is a reminder and information tool, not medical advice.

## The problem

Handwritten prescriptions are hard to read, and the instructions on them ("1-0-1",
"BD × 5 days", "after food") are easy to misunderstand. Patients, especially older
people and their carers, end up unsure which medicine to take, how much, when,
and for how long. Medicine strips get used past their expiry date, and it is
hard to know what a medicine should cost.

## What it does

| Feature | Website | Android app |
| --- | --- | --- |
| Read a prescription photo with AI (medicines and directions as separate sections) | ✓ | ✓ (camera or gallery) |
| Review every field, see uncertain fields flagged, correct and confirm | ✓ | ✓ |
| Link each medicine to its written direction | ✓ | ✓ |
| Plain-language medicine information for confirmed medicines, with sources | ✓ | ✓ |
| Medicine planner pre-filled from the confirmed prescription | ✓ | ✓ |
| Reminders | preview only | ✓ native, one per dose, works with the app closed |
| Expiry check from a strip photo | ✓ | ✓ |
| Provisional, dated price listings (no ranking) | ✓ | ✓ |
| English / Hindi | ✓ | ✓ (including dates and reminder text) |
| Photo blur and glare check before upload | | ✓ |
| 3D anatomy view | ✓ | ✓ |

Live preview: website on Vercel, API on Render (free tier; the first request after
15 minutes idle takes about 40 seconds while the server wakes up, and both apps
show a waking screen meanwhile).

## Architecture

```
 Android app (Expo / React Native)        Website (React + Vite, Vercel)
 mobile/  — branch feature/mobile-app     frontend/
            \                               /
             \  HTTPS, session cookie      /   /api rewrite
              v                           v
        FastAPI backend (Render)  — api/
          accounts (SQLite, argon2 hashes), temporary 30-minute prescription
          workspaces, review/confirm gates, scheduling, expiry, pricing routes
              |
              v
        AI and rules  — medisaathi/
          reader.py (medicines), medication_instructions.py (directions),
          strip.py (expiry), investigations.py → Google Gemini (server side only)
          schedule / confirmation logic, multilingual guards
              |
        pricing_dataset/  hand-collected, dated price observations
```

- The Gemini key lives only on the server. Neither app ever sees it.
- Prescription data is kept in a temporary server workspace (30 minutes) and on
  the phone (plans and reminders). There is no long-term medical record.

## Safety design

- **The AI only transcribes. People decide.** Every field the AI reads must be
  reviewed and explicitly confirmed before anything uses it.
- **Uncertain fields stay flagged** (blurred, missing, ambiguous dose, tapering,
  Hindi notation) and are never silently cleared.
- **No interpretation of shorthand.** Patterns such as `1-0-1`, `BD` or `OD` are
  shown exactly as written. Nothing turns them into times or doses; the user
  chooses the times and confirms each value in the planner.
- **Nothing is invented.** Missing values stay empty; salts are never guessed from
  brand names; durations are used only when written in days.
- **Medicine information** is shown only for confirmed medicines, with its sources,
  and is withheld entirely when the medicine's identity is uncertain.
- **Expiry status** is shown exactly as the server computes it from the confirmed
  date; the apps never work out dates themselves.
- **Prices** are labelled provisional and historical, with date and source. There
  is no "cheapest" ranking, because the data cannot support one.
- **Reminders** stop at the end of the course, and can hide medicine names on the
  lock screen (hidden by default in the app).

## Run it locally (Windows PowerShell)

Backend (from the repository root):

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r api\requirements.lock.txt
$env:GEMINI_API_KEY = "<your key>"           # server side only; never in the frontend
$env:GEMINI_MODEL = "gemini-3.1-flash-lite"
$env:MEDISAATHI_LOCAL_OFFLINE = "0"           # "1" = fictional fixtures, no Gemini
$env:MEDISAATHI_LOCAL_HTTPS = "0"
$env:MEDISAATHI_LOCAL_DB = "$PWD\api\runtime\local-accounts.sqlite3"
.venv\Scripts\python -m uvicorn api.local_server:app --host 127.0.0.1 --port 8005 --no-access-log
```

Website (second terminal):

```powershell
cd frontend
npm.cmd ci
$env:MEDISAATHI_PROXY_TARGET = "http://127.0.0.1:8005"
$env:VITE_MEDISAATHI_LOCAL_AUTH = "1"
npm.cmd run dev
```

Tests: `.venv\Scripts\python -m pytest -q` (backend) and `cd frontend; npm.cmd run check; npx vitest run`.

Android app: see `mobile/README.md` on the `feature/mobile-app` branch (Expo Go for
development, EAS for the installable APK).

Deployment settings: [docs/DEPLOYMENT-PREVIEW.md](docs/DEPLOYMENT-PREVIEW.md).
Demo-day steps and backup plan: [docs/HACKATHON-DEMO.md](docs/HACKATHON-DEMO.md).
Milestone notes from development are in [docs/](docs/).

### Optional shared demo account

Set these on the server (for example in Render → Environment) to create a
fictional demo login at every start-up. They are never committed:

| Variable | Meaning |
| --- | --- |
| `MEDISAATHI_DEMO_EMAIL` | Email address of the demo login |
| `MEDISAATHI_DEMO_PASSWORD` | Its password (6–128 characters) |
| `MEDISAATHI_DEMO_NAME` | Optional display name (default "Demo Patient") |

Set both email and password, or neither. The demo account cannot be renamed,
have its password changed or be deleted from the apps.

## Credits

**AI and services:** Google Gemini API (`google-genai`), Render (API hosting),
Vercel (website hosting), Expo / EAS (Android builds).

**Backend:** FastAPI, Uvicorn, Pydantic, httpx, argon2-cffi, Pillow, PyMuPDF,
rapidfuzz, pandas, NumPy, python-dotenv, defusedxml, pytest.

**Website:** React, React Router, Vite, TypeScript, Tailwind CSS, lucide-react,
three.js (MIT), Google Draco decoder (Apache 2.0), Noto Sans Devanagari (SIL OFL),
Testing Library, Vitest, jsdom.

**Android app:** Expo SDK, React Native, Expo Router, expo-notifications,
expo-image-picker, expo-image-manipulator, AsyncStorage, expo-gl / three.js,
lucide-react-native, jpeg-js (BSD-3-Clause).

**Data and models:**
- 3D anatomy: BodyParts3D, © The Database Center for Life Science (DBCLS), Japan,
  CC BY-SA 2.1 Japan; GLB conversion by the yamz8/human-body-simulator
  contributors. Full notice: `frontend/public/models/ATTRIBUTION.txt`.
- Medicine prices: hand-transcribed from public pharmacy pages (Tata 1mg,
  Apollo 24|7, PharmEasy) on the dates recorded in `pricing_dataset/`. They are
  historical observations, not live prices or offers.
- Test prescriptions: fictional images made for this project. No real patient data.

Built by the MediSaathi team. Parts of the code were written with AI assistance
(Claude Code) and reviewed by the team.
