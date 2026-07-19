import os
import time
import asyncio
import uuid
import httpx
from fastapi import APIRouter, Request, BackgroundTasks
from fastapi.responses import HTMLResponse

# Twilio requirement (make sure twilio is in requirements.txt)
try:
    from twilio.twiml.messaging_response import MessagingResponse
except ImportError:
    # Fallback if twilio SDK not perfectly installed (hackathon safe)
    class MessagingResponse:
        def __init__(self):
            self.msg = ""
        def message(self, body):
            self.msg = f"<Message>{body}</Message>"
            return self
        def __str__(self):
            return f"<?xml version=\"1.0\" encoding=\"UTF-8\"?><Response>{self.msg}</Response>"

from backend.routers.analyze import classify_transcript_llm
from backend.intelligence.correlation import ingest_case
from backend.models.case import (
    Case,
    LinkedIdentifier,
    GeoLocation,
    RedFlagEvidence,
    ChainOfCustodyEntry,
    CustodyAction,
    RiskLevel
)

router = APIRouter(prefix="/whatsapp", tags=["WhatsApp Bot"])

def create_natural_language_verdict(analysis_res) -> str:
    """
    Converts a JSON scam analysis into an empathetic, easy-to-read WhatsApp message.
    """
    if analysis_res.risk_level == "critical":
        msg = f"🚨 *CRITICAL WARNING*\n\n"
        msg += f"This appears to be a highly dangerous {analysis_res.scam_subtype.lower()}.\n\n"
        if analysis_res.red_flags:
            msg += f"🚩 *Why we flagged this:*\n- {analysis_res.red_flags[0].flag}\n\n"
        msg += f"🛑 *WHAT TO DO NEXT:*\n"
        msg += f"1. Do not transfer any money.\n"
        msg += f"2. Do not click any links or share OTPs.\n"
        msg += f"3. Block the sender immediately.\n"
        msg += f"4. If you already paid, call 1930 immediately or report on https://cybercrime.gov.in"
        return msg
        
    elif analysis_res.risk_level == "high":
        msg = f"⚠️ *HIGH RISK*\n\n"
        msg += f"This message looks very suspicious and matches patterns of {analysis_res.scam_subtype.lower()}.\n\n"
        msg += f"Please be extremely careful. {analysis_res.recommended_action}\n\n"
        msg += f"When in doubt, always contact the official organization directly."
        return msg
        
    elif analysis_res.risk_level == "medium":
        msg = f"⚠️ *EXERCISE CAUTION*\n\n"
        msg += f"This might be legitimate, but it has some suspicious elements. Do not click unverified links. Verify independently."
        return msg
        
    else:
        return f"✅ *Looks Safe*\n\nBased on our analysis, this appears to be a legitimate message. However, always stay vigilant online!"


async def process_whatsapp_message(body_text: str, sender_phone: str):
    """
    Runs the LLM, generates response, and ingests Case.
    """
    # 1. Classify the message (handle forwarded/direct pastes)
    cleaned_body = body_text.replace("Forwarded", "").strip()
    analysis_res = await classify_transcript_llm(cleaned_body, language="en")
    
    # 2. Ingest into Fusion Layer
    case_risk_eval = RiskLevel.MEDIUM
    if analysis_res.risk_level == "critical": case_risk_eval = RiskLevel.CRITICAL
    elif analysis_res.risk_level == "high": case_risk_eval = RiskLevel.HIGH
    elif analysis_res.risk_level == "low": case_risk_eval = RiskLevel.LOW
    
    linked_ids = [LinkedIdentifier(type="phone", value=sender_phone)]
    
    red_flags = [RedFlagEvidence(
        flag=rf.flag, excerpt=rf.excerpt, severity=case_risk_eval, reasoning="WhatsApp Twilio Bot interception"
    ) for rf in analysis_res.red_flags]
    
    new_case = Case(
        source_module="whatsapp_citizen",
        raw_input_reference=f"whatsapp_{int(time.time())}",
        risk_score=analysis_res.risk_score,
        risk_level=case_risk_eval,
        threat_type=analysis_res.scam_type,
        threat_subtype=analysis_res.scam_subtype,
        confidence=analysis_res.confidence,
        linked_identifiers=linked_ids,
        geolocation=GeoLocation(latitude=28.6139, longitude=77.2090, city="New Delhi", state="Delhi"), # Mock logic
        red_flags=red_flags,
        recommended_action=analysis_res.recommended_action,
        chain_of_custody=[
            ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="whatsapp_bot", detail=f"Received via Twilio WhatsApp Sandbox from {sender_phone}"),
            ChainOfCustodyEntry(action=CustodyAction.CLASSIFIED, module="core_classifier", detail=f"Classified dynamically as {analysis_res.risk_level} risk")
        ]
    )
    
    # Actually ingest into Intelligence Fusion Layer
    ingest_case(new_case)
    
    # 3. Generate natural language response
    return create_natural_language_verdict(analysis_res)


async def process_whatsapp_image(media_url: str, sender_phone: str):
    """
    Downloads Twilio media, runs the Currency CNN, creates Case, returns verdict.
    """
    # 1. Download image
    local_filename = f"/tmp/whatsapp_img_{uuid.uuid4().hex}.jpg"
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(media_url, follow_redirects=True)
            with open(local_filename, "wb") as f:
                f.write(resp.content)
                
        # 2. Run CNN Predict
        from backend.currency_cnn.predict import predict_image
        verdict, confidence = predict_image(local_filename)
        
        # 3. Build Case
        risk_level = RiskLevel.CRITICAL if verdict == "fake" else RiskLevel.LOW
        
        linked_ids = [LinkedIdentifier(type="phone", value=sender_phone)]
        red_flags = [RedFlagEvidence(
            flag=f"Banknote scanned as {verdict.upper()} via CNN detector.", 
            excerpt="currency_visual_scan", 
            severity=risk_level, 
            reasoning="MobileNetV2 counterfeit verification."
        )]
        
        new_case = Case(
            source_module="whatsapp_citizen",
            raw_input_reference=f"whatsapp_img_{int(time.time())}",
            risk_score=int(confidence * 100),
            risk_level=risk_level,
            threat_type="counterfeit_currency",
            threat_subtype="Rs 500 Note",
            confidence=confidence,
            linked_identifiers=linked_ids,
            geolocation=GeoLocation(latitude=28.6139, longitude=77.2090, city="New Delhi", state="Delhi"),
            red_flags=red_flags,
            recommended_action="Do not recirculate this note." if verdict == "fake" else "Note appears genuine.",
            chain_of_custody=[
                ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="whatsapp_bot", detail=f"Image received from {sender_phone}"),
                ChainOfCustodyEntry(action=CustodyAction.CLASSIFIED, module="currency_cnn", detail=f"CNN Verdict: {verdict}")
            ]
        )
        
        ingest_case(new_case)
        
        # 4. Generate Message
        if verdict == "fake":
            return f"🚨 *FAKE CURRENCY DETECTED*\n\nOur AI scan indicates this Rs 500 note has a {(confidence*100):.1f}% probability of being counterfeit.\n\n🛑 Do not accept this note or pass it on. Surrender it to your nearest bank branch."
        else:
            return f"✅ *APPEARS GENUINE*\n\nOur AI scan indicates this Rs 500 note is likely authentic ({(confidence*100):.1f}% certainty).\n\n(Note: This is an AI assessment and does not constitute absolute legal verification)."
            
    except Exception as e:
        print(f"Error processing image: {e}")
        return "⚠️ Sorry, we couldn't process that image. Please ensure it's a clear photo of the banknote and try again."


@router.post("/webhook")
async def twilio_whatsapp_webhook(request: Request):
    """
    Twilio posts form data here when a user messages the Sandbox number.
    Returns TwiML XML.
    """
    form_data = await request.form()
    
    # Twilio sends `Body` for the text content and `From` for the sender (e.g., whatsapp:+1234567890)
    # MediaUrl0 contains image attachments
    body_text = form_data.get("Body", "")
    sender = form_data.get("From", "unknown")
    media_url = form_data.get("MediaUrl0")
    
    resp = MessagingResponse()

    # Image processing branch
    if media_url:
        reply_msg = await process_whatsapp_image(media_url, sender)
        resp.message(reply_msg)
        return HTMLResponse(content=str(resp), media_type="application/xml")
    
    # Simple ping/pong for easy testing
    if body_text.strip().lower() in ["ping", "hello", "hi"]:
        resp = MessagingResponse()
        resp.message("Hi! I am ScamShield WhatsApp Bot. Forward or paste any suspicious message here, and I'll analyze it for scams instantly using AI.")
        return HTMLResponse(content=str(resp), media_type="application/xml")
    
    # Run the scam analysis pipeline
    reply_msg = await process_whatsapp_message(body_text, sender)
    
    # Send the response back via TwiML
    resp = MessagingResponse()
    resp.message(reply_msg)
    
    return HTMLResponse(content=str(resp), media_type="application/xml")
