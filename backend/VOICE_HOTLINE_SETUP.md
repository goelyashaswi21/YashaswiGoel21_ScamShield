# ScamShield Voice Hotline Setup

This document outlines how to set up the interactive voice verification service.

> **CRITICAL DISCLOSURE FOR HACKATHON JUDGES**  
> This is a **citizen-initiated verification service**, meaning worried citizens actively call the hotline to describe suspicious messages/calls they've received so our AI can analyze them.  
> 
> **This is NOT passive call interception.** Real-time interception of active scam calls in progress is impossible without deep core-network integration via telecom providers (Jio, Airtel) and law-enforcement wiretap authorizations. Implementing this as an active inbound service is the actual, highly-feasible market approach.

---

## 1. Local Environment Setup

The Twilio Voice webhook needs to reach your local FastAPI server.
Ensure you have ngrok running:
```bash
ngrok http 8000
```
Keep note of your forwarding URL (e.g., `https://abcdef123.ngrok-free.app`).

## 2. Twilio Voice Configuration

1. Log into your [Twilio Console](https://console.twilio.com).
2. Purchase or use a free Twilio Phone Number with **Voice** capabilities.
3. Open the **Active Numbers** list and select your number.
4. Scroll down to the **Voice Configuration** section.
5. In the **"A CALL COMES IN"** webhook field, enter:
   `https://abcdef123.ngrok-free.app/voice/interactive`
6. Set the method to **POST** and Save.

## 3. How It Works

When a user dials the Twilio number:
1. Twilio hits `/voice/interactive` on our backend.
2. We return a TwiML `<Gather>` verb that speaks an explicit English/Hindi greeting using Amazon Polly text-to-speech.
3. Twilio uses its native Speech-to-Text engine to listen to the citizen's response. 
4. Once the citizen stops speaking, Twilio posts the `SpeechResult` string back to `/voice/interactive`.
5. Our backend executes the core LLM classification pipeline on the transcript.
6. A `Case` entity is generated via Fusion Layer clustering, tagged as `source_module: "voice_hotline"`.
7. Our backend returns a synthesized verdict using English and Hindi `<Say>` tags telling the citizen what to do.

## 4. Demo Instructions

During your pitch:
1. Have a judge call the Twilio number on speakerphone.
2. They will hear the Hindi + English greeting.
3. They state something like: *"Someone called me claiming to be from FedEx customs, saying they found drugs in my parcel and I need to pay 50,000 rupees."*
4. Twilio natively transcribes and posts it to the backend.
5. In 1-2 seconds, the Voice bot will reply clearly over the phone that this is a Courier Customs Scam.
6. Pivot immediately to the React frontend dashboard to show that the call transcript and risk assessment are physically logged as a Case.
