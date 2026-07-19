# ScamShield Go-Live & Deployment Kit

This guide covers everything needed to take ScamShield from local development to a live, production-ready state for your presentation.

---

## 1. Backend Deployment (Render)

We are retaining SQLite for the database, meaning **zero external database provisioning is required**. The SQLite file is deployed alongside the app and mounted persistently using Render's disk feature.

1. Go to your [Render Dashboard](https://dashboard.render.com/) and click **New > Blueprint**.
2. Connect your GitHub repository.
3. Render will auto-detect the `render.yaml` file in the root.
4. Provide the environment variables in the Render UI when prompted:
   - `OPENAI_API_KEY`: Your OpenAI key (Required for `/analyze`)
   - `TWILIO_ACCOUNT_SID`: (Required for WhatsApp & Voice)
   - `TWILIO_AUTH_TOKEN`: (Required for WhatsApp & Voice)
   - `TWILIO_PHONE_NUMBER`: (Required for WhatsApp & Voice)
5. **Click Approve and Apply.**
6. Once deployed, note the Public URL (e.g., `https://scamshield-api.onrender.com`).
7. **Verification:** Hit `https://scamshield-api.onrender.com/health` in your browser. You should see `"status": "ok"` and `"demo_mode": true`.

---

## 2. Frontend Deployment (Vercel)

1. Go to your [Vercel Dashboard](https://vercel.com/new) and **Add New Project**.
2. Import your ScamShield GitHub repository.
3. Vercel will automatically detect the Next.js framework and use the settings we defined in `vercel.json` and `next.config.ts`.
4. In the **Environment Variables** section before deploying, add:
   - `NEXT_PUBLIC_API_URL`: Set this exactly to your Render backend URL (e.g., `https://scamshield-api.onrender.com`). DO NOT include a trailing slash.
5. **Click Deploy.**
6. **CORS Update:** Once Vercel gives you a public domain (e.g., `https://scamshield-xyz.vercel.app`), go back to your Render Dashboard > Environment Variables, and set:
   - `CORS_ORIGINS`: `https://scamshield-xyz.vercel.app`
   - (Render will trigger a quick redeploy).

---

## 3. Twilio Configuration (WhatsApp & Voice)
*Update Twilio to point to your live Render backend instead of ngrok/localhost.*

**WhatsApp Sandbox:**
1. Go to Twilio > Messaging > Try it out > Send a WhatsApp message.
2. Under "Sandbox Settings", change the **WHEN A MESSAGE COMES IN** URL to:
   `https://[YOUR_RENDER_URL]/whatsapp/webhook`
3. Hit Save.

**Voice Hotline:**
1. Go to Twilio > Phone Numbers > Manage > Active Numbers.
2. Click your ScamShield Phone Number.
3. Under "Voice & Fax", change the **A CALL COMES IN** Webhook to:
   `https://[YOUR_RENDER_URL]/voice/incoming` (HTTP POST)
4. Hit Save.

---

## 4. Rollback Safety

If a last-minute change breaks the app during the hackathon, **do not debug live**. Roll back instantly:

**Frontend Rollback (Vercel):**
1. Go to Vercel > Project > Deployments.
2. Click the three dots `...` next to yesterday's known-good deployment.
3. Select **Promote to Production** or **Revert**. Takes ~5 seconds.

**Backend Rollback (Render):**
1. Go to Render > Web Service > Events.
2. Find the "Deploy Succeeded" event from your known-good state.
3. Click **Rollback to this deploy**. Takes ~30 seconds.

---

## 5. Day-of Pre-Presentation Checklist (T-Minus 30 Mins)

Print this or keep it open on your phone.

- [ ] **Health Check:** Hit `/health` on the deployed backend URL to confirm it's awake (Render free tier sleeps after 15 mins of inactivity. Hitting it wakes it up).
- [ ] **Site Check:** Load the live Vercel site in an Incognito window. Test English/Hindi toggle.
- [ ] **Demo Mode Lock:** Confirm `SCAMSHIELD_DEMO_MODE=true` in Render env vars to avoid live LLM API latency/failures on stage.
- [ ] **Pre-Load Data:** Open the Dashboard, Network Graph, and Hotspots to ensure seed data is loaded via the API.
- [ ] **Twilio Sandbox Check:** Send `join <your-sandbox-word>` to the Twilio WhatsApp number from your demo phone to ensure your 24hr session is active.
- [ ] **Voice Check:** Dial the Twilio number to confirm the IVR picks up immediately.
- [ ] **Clean Desktop:** Close all Slack/WhatsApp/Email notifications on your laptop before plugging into the projector.
- [ ] **Backup Plan ready:** Have the MP4 screen recordings (from earlier) open in QuickTime, paused at 0:00, minimized in the dock just in case the venue wifi completely dies.
