# Jana Samparka · ಜನಸಂಪರ್ಕ

A bilingual, single-browser prototype for constituency grievance reporting in Karnataka. The demo uses Jayanagar in Bengaluru as its sample location. All establishments and reports are fictional. The sample photos are generated examples. This prototype has no government affiliation.

## Run locally

Use Node.js 22.12+ or Node.js 24. From the source directory, run the following in Windows PowerShell. On macOS or Linux, use `npm` and `npx` in place of `npm.cmd` and `npx.cmd`.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the address Vite prints, normally http://localhost:5173. For a production build and local preview use the following.

```powershell
npm.cmd run build
npm.cmd run preview
```

The build type-checks the project and writes static assets to `dist/`. To create a separate HTTPS preview on Vercel, run the following from the project root, sign in when prompted and select a Vite project. The included `vercel.json` supports direct links and refreshes.

```powershell
npx.cmd vercel login
npx.cmd vercel deploy --yes
```

## Three-minute walkthrough

Start with a sample mobile number such as `9000000000`. Select **Send OTP** and enter the demo code `123456` shown on screen. No SMS is sent. The app keeps a demo sign-in flag in session storage for this tab. The number and code are never saved. Use **Sign out** in the footer to return to the login screen.

Stay in the same browser profile and on the same origin. A phone will have its own five initial reports. Use **Reset demo** in the footer and confirm to discard all user-created data, changes and drafts and restore the five samples.

1. **0:00–0:30** — From Home switch to ಕನ್ನಡ and back to English. Choose **Report an issue** and **Food safety & hygiene**.
2. **0:30–1:15** — Select **Take photo** on a phone or **Upload photo** and use [the food sample](public/food.jpg). Avoid faces and personal information. Select **Nila Courtyard Café** to fill the sample locality. Enter “The snack trays were uncovered near the entrance.” Submit once.
3. **1:15–1:40** — Point out the new JS ID, photo, status and simulated message. Under **Demo role** select **Vendor**. Open the first complaint by its ID and choose **Simulate no response (48h)**.
4. **1:40–2:30** — Switch to **MLA office**, select **Escalated** and open the ID. Inspect the evidence, enter “Please review the counter hygiene” and choose **Refer to authority**.
5. **2:30–3:00** — Choose **View citizen tracking** to show the referral. A late vendor reply preserves office oversight. To close a case after review, the office must enter a reason, confirm the evidence review and select **Confirm resolution**.

For the response branch, open an awaiting case in Vendor, acknowledge it, describe the corrective action and submit. The case waits for office review. The office can resolve it after confirming the action or escalate with a reason. Unknown or unmatched parties go to office review directly.

## Routes

| Path | Purpose |
| --- | --- |
| `/` | Citizen home and three recent reports |
| `/report` | Category selection |
| `/report/details` | Camera, gallery, establishment, description and location |
| `/complaints` and `/complaints/:id` | Search, confirmation, evidence, status and timeline |
| `/vendor` and `/vendor/:id` | Matched cases, acknowledgement, response and missed deadline |
| `/office` and `/office/:id` | Counts, filters, remarks, review, referral and resolution |

## Behavior and limits

- React, Vite, TypeScript, Tailwind, Lucide and React Router. Local fonts support English and Kannada. Typed text is preserved. Kannada copy needs native-speaker review before public release.
- IndexedDB saves records, event histories and JPEG evidence together. Photos are scaled to a maximum long edge of 1280 pixels. Local storage holds preferences and a complaint metadata index. Drafts survive in-app navigation and language switching, but a hard refresh discards an unsubmitted draft.
- Only the demo control advances the 48-hour deadline. Timeline timestamps show when the presenter acted. Pending includes all open cases except those currently marked escalated. A referral moves the case into the pending group.
- Sign-in, directory matching, SMS, WhatsApp, deadlines and referrals are simulations. No real messages or government requests are made. Reports remain unverified. The demo OTP and role selector provide no access control. There is no server sync or authentication service. Never enter real complaints or private information.
- Desktop Chrome checks covered upload, file input configuration, replacement, removal, validation, bilingual switching, shared photos after reload, vendor and office paths, late replies, manual escalation, unknown parties and reset. The production build passed.
- **Phone check still required.** Open the HTTPS preview on Android Chrome. Try the rear camera, cancel or deny access to confirm the gallery fallback, retake a photo, submit and reload. Confirm the image in both other roles. Native camera behavior and supported file formats depend on the browser. Optional geolocation requires permission. Manual entry works without it.
