# Hackathon demo: script, checklist and backup plan

Fictional data only. Present MediSaathi as a reminder and information tool, not medical advice.

## What you need

- Android phone with the **installed APK** (not Expo Go: Expo Go can't do exact-time
  reminders), notifications allowed, **Alarms & reminders** allowed, battery
  optimisation off for MediSaathi.
- The fictional prescription `fictional_rx_written_dose.png` **printed on paper**
  (in `docs/demo/`), plus a fictional strip photo.
- The shared demo login (the values you set in Render as `MEDISAATHI_DEMO_EMAIL` /
  `MEDISAATHI_DEMO_PASSWORD`; never write them on slides).
- Laptop with the website open, the backup video downloaded, and a phone hotspot.

## 10 minutes before

1. Open `https://medisaathi-9vah.onrender.com/api/health` on the laptop. Wait for
   `"status":"ok"` (up to about 45 s if it was asleep). The keep-warm ping should
   already have done this.
2. Open the website and sign in with the demo login.
3. On the phone, open MediSaathi, sign in with the demo login, check Home says
   **Connected**.
4. Planner: delete leftover plans from rehearsals. Settings: language English,
   lock-screen names as you want them shown.
5. Do one rehearsal scan if time allows (it also warms Gemini), then remove it.
6. Turn on Do Not Disturb exceptions so the reminder sound is heard; set volume up.
7. Start the phone's screen recorder only if you want a fresh backup clip.

## The 3-minute story

One person, one prescription: "Asha's father came home with a handwritten
prescription. Let's make sure he takes it right."

| Time | Do | Say |
| --- | --- | --- |
| 0:00 | Show the paper prescription. | Handwriting and shorthand cause dosing mistakes. MediSaathi reads it, but people stay in control. |
| 0:15 | App → **Add prescription** → take a photo of the paper. | The app checks the photo for blur and glare before it uploads. |
| 0:25 | **Analyze Prescription with AI**. While Gemini reads (10–20 s): | Gemini reads medicines and directions separately. It only transcribes; it never guesses missing values or turns "1-0-1" into times. |
| 0:45 | Review screen: point at a flagged field. Correct one thing. Pick **Direction for this medicine** for each medicine. Tick the box, **Confirm medicines**. | Every field is checked and confirmed by the person. Uncertain fields stay flagged. |
| 1:20 | **Add medicines to planner** → **Add** on Dolo 650. | Name, strength, 1 tablet and 5 days come from the confirmed prescription, and each still needs a tick. The written pattern is shown as written; you choose the times. |
| 1:35 | Tick the values, choose **Today** and a time **3 minutes from now**, **Save**. Show "Reminders scheduled until…". | One reminder per dose, stopping when the course ends. |
| 1:55 | Quick extras: **Expiry** with the strip photo (status shown exactly as the server decides), then **Prices** (provisional, dated listings, no "cheapest" claim). Optional: switch to हिंदी for two seconds. | |
| 2:40 | Swipe the app away and lock the phone. | The reminder doesn't need the app open, or even the internet. |
| ~2:55 | Reminder arrives on the lock screen. Show it. | Lock-screen text can hide the medicine name for privacy. |

If the reminder is late, keep talking about the safety design for 20 seconds, then
show the backup clip of a reminder arriving.

## Backup plan

### Record beforehand (on the phone, with the demo account)

1. The full story above in one take, including the lock screen and the reminder
   arriving with the app closed (Android Quick Settings → Screen record, with sound).
2. A 10-second clip of only the reminder arriving.
3. The website doing the same scan and review on the laptop.

Keep the files on the laptop **and** on the phone (offline, not only in the cloud).

### If the server or Wi-Fi fails

- **Phone planner keeps working offline.** Plans and reminders live on the phone. A
  plan created before the demo, with a reminder due during your slot, will fire
  without any connection. Create one 15 minutes before you present as insurance.
- **Switch to the phone hotspot** for the laptop and phone; the API is a normal
  HTTPS site.
- **Website without the internet or Gemini** (laptop): run the backend locally in
  offline fixture mode. It uses a built-in fictional prescription and never calls Gemini.

  ```powershell
  cd <repository>
  .venv\Scripts\python -m api.demo_fixture --write-fixtures   # writes api\.venv\demo16c\fictional-prescription.png
  $env:MEDISAATHI_LOCAL_OFFLINE = "1"
  $env:MEDISAATHI_LOCAL_HTTPS = "0"
  $env:MEDISAATHI_LOCAL_DB = "$PWD\api\runtime\local-accounts.sqlite3"
  .venv\Scripts\python -m uvicorn api.local_server:app --host 127.0.0.1 --port 8005 --no-access-log
  ```

  Second terminal:

  ```powershell
  cd frontend
  $env:MEDISAATHI_PROXY_TARGET = "http://127.0.0.1:8005"
  $env:VITE_MEDISAATHI_LOCAL_AUTH = "1"
  $env:VITE_MEDISAATHI_OFFLINE_DEMO = "1"
  npm.cmd run dev
  ```

  Open the printed local address, create a fictional local account, upload
  `fictional-prescription.png`. Say clearly that this is the offline fixture.
  Set it up and test it the day before; it needs `npm.cmd ci` done in advance.
- **Everything fails:** play the recorded video and narrate.

## Keep the server warm

Render's free tier sleeps after 15 minutes without requests. On the demo day, a free
scheduler such as cron-job.org can call `https://medisaathi-9vah.onrender.com/api/health`
every 10 minutes from an hour before until the end of judging. Turn it off afterwards.
Note that a sleeping or restarted server loses ordinary accounts; the shared demo
account is recreated automatically at start-up.
