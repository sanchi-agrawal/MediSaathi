# Website and app, side by side

Each image puts a website page (left, Chrome at a 412 × 915 phone viewport) next
to the matching app screen (right, Expo Go on the Android emulator
`Medium_Phone_API_36.1`, 1080 × 2400). Both used the deployed backend and a
fictional account, deleted afterwards.

Captured on 26 Dec 2026, from `feature/mobile-app` and the live website.

| Screen | Image | Differences, and why |
| --- | --- | --- |
| Welcome | [01](01-welcome.jpg) | Same hero and copy. The app's top bar stacks the brand and language switch over **Sign in** / **Get started**, because a phone is narrower than the website's nav row. |
| Anatomy model | [02](02-anatomy.jpg) | Same models, organs, colours and lights. The skin is slightly bluer in the app: it has no studio reflection map, which expo-gl can't run. The app's instruction reads "Drag sideways… tap an organ" instead of "Move your pointer", because phones have no pointer. |
| Sign in | [03](03-sign-in.jpg) | Same layout, fields and notes. The app says the account is saved "on the MediSaathi server", not "on this computer", because that's where it is. |
| Sign up | [04](04-sign-up.jpg) | Same fields, rules and notes. |
| Overview | [05](05-overview.jpg) | Same sections. The app adds a server status notice ("Connected to MediSaathi"), because a phone must cope with the server sleeping. The website's demo banner ("Public preview…") is shown in the app as the disclaimer on the welcome page and in Settings. |
| Navigation | [06](06-navigation.jpg) | The website's sidebar becomes tabs (Overview, Analysis, Schedule, More). The other sidebar links and the sidebar's help card are at the top of **More**. The website's page search isn't in the app. |
| Analysis | [07](07-analysis.jpg) | Same heading, steps and panel. The app has **Take photo** and **Choose from gallery** instead of a drop zone, and accepts JPEG/PNG only (no PDF/DOCX). |
| Photo selected | [08](08-photo-selected.jpg) | Same preview, section choice and **Analyze Prescription with AI** button. |
| Review | [09](09-review.jpg) | Same ten fields and labels, original OCR text, read-only confidence and review flag. The app saves and confirms in one step. Dosage instructions are shown read-only. |
| My medicines | [10](10-my-medicines.jpg) | Same workspace panel and candidate matching. |
| Schedule | [11](11-schedule.jpg) | Same planner heading, notices, calendar and daily list. The app adds phone reminders (permission, test reminder, "Due in the last 2 hours", "scheduled until"), and its notice says reminders are sent on this phone. The written pattern is shown as written, never turned into times. The website's named slots and schedule-to-prescription links aren't in the app. |
| Strip Expiry | [12](12-strip-expiry.jpg) | Same heading, panel and notices; camera and gallery buttons instead of a drop zone. |
| Medicine pricing | [13](13-pricing.jpg) | Same provisional notice, search, product facts and filters. The website's sort control isn't in the app: the server reports comparisons as disabled, so the app shows no ranking. |
| Settings | [14](14-settings.jpg) | Same Profile, Appearance, Language, Account & Security, Privacy & Data and Danger Zone sections. The app adds Reminders and Connection sections. |
| Overview in Hindi | [15](15-overview-hindi.jpg) | Same Hindi text, from the website's own dictionaries. |
| Welcome in Hindi | [16](16-welcome-hindi.jpg) | Same Hindi text and Devanagari font. |
| App-only steps | [17](17-app-only-demo-flow.jpg) | The rest of the demo flow, which the website doesn't have: confirmed medicines going to the planner, the plan editor with every value confirmed, the saved plan with its reminders, a delivered dose reminder with names hidden, a Strip Expiry result, and the sign-out warning. |

## How these were made

- **Website:** `playwright-core` driving the installed Chrome at 412 × 915 (device scale 2) against https://medi-saathi-6vpk.vercel.app.
- **App:** Expo Go on the emulator, driven with `adb` (taps, text, `screencap`).
- **Images:** both sides scaled to 412 px wide and cropped to the first screen.
