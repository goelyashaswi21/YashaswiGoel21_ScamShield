import os
import time
import asyncio
import json
from typing import Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from openai import AsyncOpenAI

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

router = APIRouter(prefix="/citizen", tags=["Citizen Shield"])

class CitizenChatRequest(BaseModel):
    message: str
    language: Literal["en", "hi", "bn"] = "en"

class CitizenChatResponse(BaseModel):
    translated_response: str
    risk_level: str

# Offline Translation Mock for Demo Mode
OFFLINE_HINDI_RESPONSES = {
    "critical": "🚨 चेतावनी: यह उच्च जोखिम वाला फ्रॉड हो सकता है। किसी भी लिंक पर क्लिक न करें, न ही पैसे भेजें। तुरंत 1930 डायल करें या cybercrime.gov.in पर रिपोर्ट करें।",
    "high": "⚠️ सतर्क रहें: यह संदेहास्पद लग रहा है। कृपया इस पर भरोसा न करें और कोई भी निजी जानकारी साझा न करें।",
    "low": "✅ यह सुरक्षित प्रतीत होता है। फिर भी, ऑनलाइन लेनदेन करते समय हमेशा सतर्क रहें।"
}
OFFLINE_BENGALI_RESPONSES = {
    "critical": "🚨 সতর্কতা: এটি একটি উচ্চ ঝুঁকিপূর্ণ জালিয়াতি হতে পারে। কোনো লিঙ্কে ক্লিক করবেন না, বা টাকা পাঠাবেন না। অবিলম্বে 1930 নম্বরে কল করুন।",
    "high": "⚠️ সতর্ক থাকুন: এটি সন্দেহজনক। অনুগ্রহ করে বিশ্বাস করবেন না এবং ব্যক্তিগত তথ্য শেয়ার করবেন না।",
    "low": "✅ এটি নিরাপদ বলে মনে হচ্ছে। তবে অনলাইন লেনদেন করার সময় সর্বদা সতর্ক থাকুন।"
}

TRANSLATION_PROMPT = """
You are a friendly, conversational WhatsApp chatbot assisting Indian citizens with fraud and scam protection.
A user asked about a suspicious message. We analyzed it and found the following risk level and recommended action.

Risk Level (internal): {risk_level}
Internal Recommendation: {recommended_action}
Flagged Reasons: {flags}

TASK:
Craft a short, empathetic, conversational warning message in {language_name}.
If it's critical/high risk, use severe warning emojis (🚨, ⚠️) and aggressively advise them not to pay money or click links.
If it's safe (low risk), use reassuring emojis (✅) and tell them it's likely safe.
Do not use mechanical lists or robotic language. Sound like a helpful police friend chatting on WhatsApp.
Return JUST the final localized message string, nothing else.
"""

@router.post("/chat", response_model=CitizenChatResponse)
async def analyze_citizen_chat(body: CitizenChatRequest):
    if not body.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
        
    start_time = time.time()
    
    # 1. Run core logic
    # The analyze endpoint converts 'hi' / 'bn' to our supported language subsets implicitly
    base_lang = body.language if body.language in ["en", "hi"] else "en"
    analysis_res = await classify_transcript_llm(body.message, language=base_lang)
    
    # 2. Ingest Case mapped via Citizen Interface
    case_risk_eval = RiskLevel.MEDIUM
    if analysis_res.risk_level == "critical": case_risk_eval = RiskLevel.CRITICAL
    elif analysis_res.risk_level == "high": case_risk_eval = RiskLevel.HIGH
    elif analysis_res.risk_level == "low": case_risk_eval = RiskLevel.LOW
    
    # Create Case metadata
    linked_ids = []
    # If there are numbers or IPs we could extract them, but for the minimal prototype we omit or mock a device footprint
    linked_ids.append(LinkedIdentifier(type="device_fingerprint", value="whatsapp_citizen_mock_id"))
    
    red_flags = [RedFlagEvidence(
        flag=rf.flag, excerpt=rf.excerpt, severity=case_risk_eval, reasoning="Citizen chat intercept"
    ) for rf in analysis_res.red_flags]
    
    new_case = Case(
        source_module="citizen_whatsapp_bot",
        raw_input_reference=f"citizen_chat_{int(time.time())}",
        risk_score=analysis_res.risk_score,
        risk_level=case_risk_eval,
        threat_type=analysis_res.scam_type,
        threat_subtype=analysis_res.scam_subtype,
        confidence=analysis_res.confidence,
        linked_identifiers=linked_ids,
        geolocation=GeoLocation(latitude=19.0760, longitude=72.8777, city="Mumbai", state="Maharashtra"),  # Mock city for citizen
        red_flags=red_flags,
        recommended_action=analysis_res.recommended_action,
        chain_of_custody=[
            ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="citizen_bot", detail="Citizen submitted message via WhatsApp mock"),
            ChainOfCustodyEntry(action=CustodyAction.CLASSIFIED, module="core_classifier", detail=f"Classified via GPT-4o-mini as {analysis_res.scam_subtype}")
        ]
    )
    
    # Actually ingest into Intelligence Fusion Layer!
    ingest_case(new_case)
    
    # 3. Translate to requested language format
    demo_mode = os.environ.get("SCAMSHIELD_DEMO_MODE", "false").lower() == "true"
    api_key = os.environ.get("OPENAI_API_KEY")
    
    flags_text = "; ".join([f.flag for f in analysis_res.red_flags])
    
    if demo_mode or not api_key:
        # Offline Translation Mock Fallbacks
        time.sleep(0.5)
        if body.language == "hi":
            return CitizenChatResponse(translated_response=OFFLINE_HINDI_RESPONSES.get(analysis_res.risk_level, OFFLINE_HINDI_RESPONSES["low"]), risk_level=analysis_res.risk_level)
        elif body.language == "bn":
            return CitizenChatResponse(translated_response=OFFLINE_BENGALI_RESPONSES.get(analysis_res.risk_level, OFFLINE_BENGALI_RESPONSES["low"]), risk_level=analysis_res.risk_level)
        else:
            msg = "✅ Looks safe!"
            if analysis_res.risk_level == "critical": msg = f"🚨 WARNING: This is highly likely a {analysis_res.scam_subtype}. Do not click links or pay money. Report to 1930."
            elif analysis_res.risk_level == "high": msg = f"⚠️ Be careful. This is suspicious and looks like a {analysis_res.scam_subtype}. Do not trust it."
            return CitizenChatResponse(translated_response=msg, risk_level=analysis_res.risk_level)
            
    # Online LLM translation
    client = AsyncOpenAI(api_key=api_key)
    lang_map = {"en": "English", "hi": "Hindi", "bn": "Bengali"}
    
    try:
        raw_response = await client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "user", "content": TRANSLATION_PROMPT.format(
                    risk_level=analysis_res.risk_level,
                    recommended_action=analysis_res.recommended_action,
                    flags=flags_text,
                    language_name=lang_map.get(body.language, "English")
                )}
            ],
            temperature=0.7,
            max_tokens=200
        )
        final_msg = raw_response.choices[0].message.content.strip()
    except Exception as e:
        final_msg = f"⚠️ Systems are currently slow, but our backend flagged this as {analysis_res.risk_level} risk. Be very careful."
        
    return CitizenChatResponse(
        translated_response=final_msg,
        risk_level=analysis_res.risk_level
    )
