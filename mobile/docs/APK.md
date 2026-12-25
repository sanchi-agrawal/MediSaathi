# Build, install and test the Android APK

The APK is built in Expo's cloud (EAS Build), so you don't need Android Studio
or Java on your PC. The `preview` profile in `eas.json` produces an `.apk` you
can install directly on a phone.

## 1. Build (needs your Expo account)

You do these steps yourself. Claude never logs in or enters credentials.

```powershell
cd C:\Users\ASHTAMI\MediSaathi-Mobile\mobile

# One time: sign in to your Expo account (create one at expo.dev if needed).
npx eas-cli@latest login

# One time: link this app to an EAS project.
# This adds "extra.eas.projectId" and "owner" to app.json. Commit that change.
npx eas-cli@latest init

# Every build. When asked "Generate a new Android Keystore?", answer Yes:
# EAS stores the signing key for you.
npx eas-cli@latest build --platform android --profile preview
```

- Build from a clean working tree (`git status` shows nothing to commit), so the APK matches what is on GitHub.
- A free-plan build can wait in a queue. Expect 10 to 30 minutes.
- When it finishes, the terminal prints a link and a QR code. The same build is listed at expo.dev under the project's **Builds**.
- The server addresses are set in `eas.json` (`env`). They are public values, not secrets.

## 2. Install on your phone

1. On the phone, open the build link (scan the QR code, or open expo.dev → Builds → the build → **Install**).
2. Download the `.apk`. Android will ask to allow your browser to **install unknown apps**: allow it for this install.
3. Open the downloaded file and tap **Install**. If Play Protect warns about an unknown developer, choose **Install anyway**. This is expected for an app that is not from the Play Store.
4. If you already had a previous MediSaathi APK, installing over it keeps your plans. If Android says the package conflicts, uninstall the old one first: plans and the saved sign-in on the phone are then lost.

The installed app is separate from Expo Go. Data from Expo Go (plans, sign-in) does not carry over.

## 3. Test checklist on the APK

Use a fictional account and the fictional demo prescription
(`api/smoke/fictional_demo.png`).

### Sign-in survives a force stop
1. Sign in. Wait about a minute.
2. Settings → Apps → MediSaathi → **Force stop**. Open the app again.
3. Expected: the tabs open without the sign-in screen, and Profile → "This session" says *Restored automatically when the app opened*.
   - If it instead says *Ended. Sign in again…*, report it. Plans and reminders should still be there either way.

### Planner works without the server
1. Turn on airplane mode. Force stop the app and open it again.
2. Expected: the tabs open, and the Planner shows your plans. Home and Scan say the server can't be reached; Planner works normally.

### Exact-timed reminders
1. Planner → **Allow notifications** → Allow.
2. If the planner shows "Reminders may arrive a few minutes late", tap **Allow exact timing**. Turn on **Alarms & reminders** for MediSaathi and go back. Expected: the warning disappears.
3. Add a medicine yourself, starting **Today**, with a time 3 minutes from now. Lock the phone and leave it.
4. Expected: the reminder arrives within the same minute. Write down the scheduled and actual times.
5. Longer test: plan a dose 30 to 60 minutes ahead, leave the phone locked, unplugged and still. Expected: it still arrives on time.
6. Tap the notification. Expected: the app opens on the Planner.

### Reminders after a phone restart
1. Plan two doses: one about 10 minutes ahead and one about 20 minutes ahead.
2. Restart the phone. Unlock it once, but **don't open MediSaathi**.
3. Expected: both reminders arrive on time without opening the app.
4. If they don't arrive on a Xiaomi, Redmi, POCO, Realme, Oppo, Vivo, OnePlus or Samsung phone, follow the battery and autostart steps that the Planner shows, then repeat.

Note: **Force stop** (as in the sign-in test) makes Android delete all of the app's scheduled alarms until it is opened again. That is Android behaviour, not a bug. Opening the app re-schedules them. A normal restart does not delete them.

### Lock-screen privacy
1. Profile → keep **Hide medicine names on the lock screen** on (default).
2. Lock the phone and wait for a reminder. Expected: the lock screen shows *Time for your medicine*. After unlocking, the notification shows the medicine name and dose.

### Permissions
Settings → Apps → MediSaathi → Permissions. Expected: only **Camera**, **Notifications**, and (under special access) **Alarms & reminders**. There should be no storage, microphone, or "display over other apps" permission.
