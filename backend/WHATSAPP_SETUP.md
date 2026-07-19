# ScamShield WhatsApp Bot Setup (Twilio Sandbox)

This guide explains how to get the ScamShield WhatsApp interaction flow running end-to-end for the hackathon demo.

## Concept
We use the **Twilio WhatsApp Sandbox** to quickly deploy a mock production environment without waiting weeks for Meta's official WhatsApp Business API verification. 

When a user forwards a suspicious message to the Twilio number, Twilio hits our FastAPI webhook (`/whatsapp/webhook`), we analyze it in real-time, generate a natural language warning, and ingest the incident into the unified Case dashboard.

---

## 1. Local Environment Setup (Ngrok)

Twilio requires a public HTTPS endpoint to route incoming WhatsApp messages. 

1. Install `ngrok` if you haven't already.
2. Ensure the FastAPI backend is running: `uvicorn backend.main:app --reload --port 8000`
3. Expose the port: `ngrok http 8000`
4. Copy the forwarding URL (e.g., `https://abcdef123.ngrok-free.app`).

---

## 2. Twilio Sandbox Setup

1. Log into your [Twilio Console](https://console.twilio.com).
2. Navigate to **Messaging > Try it out > Send a WhatsApp message**.
3. Under "Sandbox Settings", you'll see a shared WhatsApp number (e.g., `+1 415 523 8886`) and a join code (e.g., `join something-something`).
4. **Configure the Webhook**: Under the "When a message comes in" field, paste your ngrok URL with the route appended:
   `https://abcdef123.ngrok-free.app/whatsapp/webhook` (Make sure it's set to `POST`).
5. Save exactly.

---

## 3. Demo Walkthrough / Onboarding Flow

**User Onboarding Copy (To show in Demo/Pitch):**
> "To test ScamShield right now, simply send `join <your-code>` via WhatsApp to `<twilio-number>`. After joining, whenever you receive a suspicious forward, just send it directly to our agent!"

**Demo Script (The "Aha" Moment):**
1. Send the join code from your personal phone.
2. Forward the following dummy scam text to the bot:
   *“Sir main Inspector Rawat bol raha hoon CBI se. Aapka Aadhaar money laundering mein use hua hai. Turant ₹1,25,000 transfer karo warna digital arrest ho jaoge.”*
3. Show the bot instantly replying with 🚨 **CRITICAL WARNING** and outlining clear steps (block, don't pay 1930).
4. **CRITICAL:** Switch tabs rapidly to your frontend Intelligence Dashboard. Refresh, and show the exact same message ingested as a `High Risk Case`, cleanly analyzed by the LLM and stored securely with chain-of-custody tracking. 

---

## 4. Scaling Roadmap (Hackathon Transparency)

*(Include this explicitly in the pitch deck)*

While the Twilio Sandbox provides an incredible proof-of-concept, for production deployment at a citizen scale, the system architecture will shift to **Meta's WhatsApp Cloud API**:

* **Current (Pilot) State**: Twilio Sandbox. Requires a "join" keyword. Bounded by Twilio rate limits.
* **Production State (Post-Hackathon)**: Meta WhatsApp Business API integration. Requires official government or enterprise business verification via Meta. Allows organic discovery, a verified green checkmark, and uncapped message scaling managed purely through Azure/AWS infrastructure. 
* **Backend Implications**: We would swap the Twilio TwiML schema for Meta's native JSON webhook schema in the `/whatsapp/webhook` endpoint. The core LLM logic and AI correlation engine requires **zero** changes.
