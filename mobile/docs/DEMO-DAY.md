# Demo day: keeping the server awake, and what to do 10 minutes before

> The full 3-minute demo story and backup plan are in `docs/HACKATHON-DEMO.md` on the `polish/hackathon` branch (and on `main` once merged).

This guide is for the presenter. It covers three things:

1. Keeping the free Render server awake.
2. Choosing a demo prescription.
3. A checklist for the 10 minutes before you present.

Use fictional data only.

## 1. Keep the server awake (free, about 5 minutes to set up)

**The problem.** Render's free plan puts the API to sleep after 15 minutes without a visit, and the first request after that takes 30 to 60 seconds. Both the website and the app now show a "Waking up MediSaathi" screen while this happens. It's still better to avoid the wait while judges are watching.

**The fix.** An outside service visits `https://medisaathi-9vah.onrender.com/api/health` every 10 minutes during your demo window. That endpoint is cheap: it never calls Gemini.

**Set it up on cron-job.org.** It's free and needs only an email sign-up, which you do yourself:

1. Create an account at https://cron-job.org and choose **Create cronjob**.
2. Fill in:
   - **Title:** MediSaathi keep-warm
   - **URL:** `https://medisaathi-9vah.onrender.com/api/health`
3. Under **Execution schedule**, choose **Custom**:
   - **Minutes:** every 10 (`*/10`)
   - **Hours:** 8–21
   - **Days:** only your demo days, e.g. 9 and 10 January.
4. Set the time zone to **Asia/Kolkata**, then save.
5. Check that the job's history shows `200 OK` after the first run.

**Why only demo days.** Render's free plan includes about 750 instance-hours a month per workspace. One service that never sleeps uses about 744 hours in a 31-day month. If your Render workspace has any other free service, pinging around the clock could use up the hours and suspend the API until the next month. Limiting the pings to demo days avoids that.

**Turning it off.** Pause or delete the cron job after the demo.

**Another option.** UptimeRobot (free, checks every 5 minutes) works the same way. Its free plan is for non-commercial use, which a hackathon is.

## 2. Which fictional prescription to use

| Image | What the planner gets after you link each medicine to its direction |
| --- | --- |
| `api/smoke/fictional_demo.png` ("1 - 0 - 1 x 5 days") | Name, strength and **duration**. The dose isn't written, so you type it. |
| `mobile/docs/demo/fictional_rx_written_dose.png` ("1 tablet twice daily x 5 days") | Name, strength, duration, **dose and unit**. Each value needs its own tick. You choose the times. |

Both were tested end to end against the live server on 30 December 2026.

The second image makes the strongest demo. It shows the AI's reading flowing all the way into the planner, while every value still needs a person's confirmation. To regenerate it, run `python make_fictional_rx.py out.png` in `mobile/docs/demo/`. It uses the Segoe Print font that ships with Windows.

In both cases the reader flags every direction for review, so the planner shows "The reader flagged this direction". Leave that warning in the demo: it shows the safety rules at work.

## 3. Ten minutes before you present

**Phone**
1. Charge it and turn on Do Not Disturb, but allow alarms and MediSaathi.
2. Open MediSaathi and wait for **Connected to MediSaathi** on Overview. If you see "Waking up MediSaathi", wait. It takes up to a minute.
3. **Sign in** with the shared demo login, once the server has `MEDISAATHI_DEMO_EMAIL` and `MEDISAATHI_DEMO_PASSWORD` set (Render → Environment). That account is recreated every time the server starts. Ordinary accounts can disappear when the server restarts; if one does, use **Create the account again** with the same fictional email.
4. **Planner:** tap **Send a test reminder** and check that it arrives. Then delete any old demo plans so the list is clean.
5. Set the language you'll start in (English or हिंदी).

**Laptop**
1. Open the website (`https://medi-saathi-6vpk.vercel.app/`) and sign in with the same account. This also wakes the server if the phone hasn't.
2. Open the demo prescription image full screen, ready to photograph. Turn the screen brightness up and avoid reflections.
3. Keep a second tab open on `https://medisaathi-9vah.onrender.com/api/health`. It should show `"status":"ok"`.

**Two minutes before**
- Run one throwaway scan so Gemini is warm. The real one is then faster.
- Lock the phone, then unlock it on the Overview screen.

**If something fails on stage**
- **Waking screen:** say "the free server is waking up". The planner still works, so show it while you wait.
- **429 "Too many attempts":** once the throttle change on `polish/hackathon` is deployed, the limit is 10 sign-in attempts per email in 15 minutes (200 for the shared demo login; successful sign-ins count too), so use a different fictional email. Before that change, the limit is 30 attempts in 15 minutes shared by everyone, so wait 15 minutes.
- **"Please upload your prescription again":** the server keeps a prescription for 30 minutes. Scan again.
