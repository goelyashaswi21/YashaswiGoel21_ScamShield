"""
ScamShield Seed Data — Populates the intelligence store with 10 realistic
cases and at least 2 campaign clusters for demo purposes.

This runs at FastAPI startup via a lifespan event.
"""

from __future__ import annotations

from backend.intelligence.correlation import ingest_case
from backend.models.case import (
    Case,
    ChainOfCustodyEntry,
    CustodyAction,
    GeoLocation,
    LinkedIdentifier,
    RedFlagEvidence,
    RiskLevel,
)


def seed_demo_data():
    """Seed 10 cases with 2 distinct campaign clusters + 2 standalone cases."""
    from backend.intelligence.correlation import get_all_cases
    if len(get_all_cases()) > 0:
        print("Database already seeded, skipping.")
        return

    # ════════════════════════════════════════════════════════════════════════
    # CAMPAIGN 1: "Mumbai CBI Impersonation Ring"
    # 4 cases sharing phone +91-9876543210 and UPI darkfund@ybl
    # ════════════════════════════════════════════════════════════════════════

    ingest_case(Case(
        case_id="CASE-DA001",
        timestamp="2026-07-08T14:22:00Z",
        source_module="digital_arrest_classifier",
        raw_input_reference="sha256:a1b2c3d4...transcript_cbi_impersonation_01",
        risk_score=98,
        risk_level=RiskLevel.CRITICAL,
        threat_type="digital_arrest_impersonation",
        threat_subtype="Fake CBI Officer",
        confidence=0.97,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-9876543210"),
            LinkedIdentifier(type="upi_id", value="darkfund@ybl"),
        ],
        geolocation=GeoLocation(latitude=19.0760, longitude=72.8777, city="Mumbai", state="Maharashtra"),
        red_flags=[
            RedFlagEvidence(
                flag="Authority impersonation — caller claims CBI rank",
                excerpt="I am Sub-Inspector Suresh Kumar from the Mumbai CBI office",
                severity=RiskLevel.CRITICAL,
                reasoning="CBI officers never cold-call citizens. No legitimate law enforcement demands action over phone calls.",
            ),
            RedFlagEvidence(
                flag="Digital arrest threat",
                excerpt="You are now under digital arrest, do not disconnect",
                severity=RiskLevel.CRITICAL,
                reasoning="'Digital arrest' is not a legal concept in Indian law. This is a known social engineering tactic.",
            ),
            RedFlagEvidence(
                flag="Immediate UPI payment demand",
                excerpt="Transfer ₹2,50,000 to this UPI ID to prove your innocence",
                severity=RiskLevel.CRITICAL,
                reasoning="Law enforcement never demands money via UPI. This is the financial extraction phase of the scam.",
            ),
        ],
        recommended_action="Disconnect immediately. File FIR at cybercrime.gov.in. Block the caller.",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T14:22:00Z",
                action=CustodyAction.INGESTED,
                module="sms_gateway",
                detail="Transcript received via call recording analysis",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T14:22:01Z",
                action=CustodyAction.CLASSIFIED,
                module="digital_arrest_classifier",
                detail="GPT-4o-mini classification: digital_arrest_impersonation (confidence: 0.97)",
            ),
        ],
    ))

    ingest_case(Case(
        case_id="CASE-DA002",
        timestamp="2026-07-08T15:10:00Z",
        source_module="digital_arrest_classifier",
        raw_input_reference="sha256:e5f6g7h8...transcript_cbi_impersonation_02",
        risk_score=95,
        risk_level=RiskLevel.CRITICAL,
        threat_type="digital_arrest_impersonation",
        threat_subtype="Fake Police Inspector",
        confidence=0.94,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-9876543210"),
            LinkedIdentifier(type="upi_id", value="darkfund@ybl"),
            LinkedIdentifier(type="phone", value="+91-8765432109"),
        ],
        geolocation=GeoLocation(latitude=19.0330, longitude=73.0297, city="Navi Mumbai", state="Maharashtra"),
        red_flags=[
            RedFlagEvidence(
                flag="Same caller phone as CASE-DA001",
                excerpt="Call from +91-9876543210",
                severity=RiskLevel.HIGH,
                reasoning="This phone number has been flagged in a previous case, suggesting a coordinated operation.",
            ),
            RedFlagEvidence(
                flag="Money laundering accusation",
                excerpt="Your Aadhaar is linked to a money laundering case",
                severity=RiskLevel.CRITICAL,
                reasoning="Fake accusations of financial crimes are used to create panic and compliance.",
            ),
        ],
        recommended_action="Do not comply. Report to 1930 (national cybercrime helpline).",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T15:10:00Z",
                action=CustodyAction.INGESTED,
                module="whatsapp_monitor",
                detail="WhatsApp call transcript ingested",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T15:10:02Z",
                action=CustodyAction.CLASSIFIED,
                module="digital_arrest_classifier",
                detail="Classified as digital_arrest_impersonation (confidence: 0.94)",
            ),
        ],
    ))

    ingest_case(Case(
        case_id="CASE-DA003",
        timestamp="2026-07-08T16:45:00Z",
        source_module="digital_arrest_classifier",
        raw_input_reference="sha256:i9j0k1l2...transcript_arrest_threat_03",
        risk_score=92,
        risk_level=RiskLevel.CRITICAL,
        threat_type="digital_arrest_impersonation",
        threat_subtype="Fake Narcotics Bureau",
        confidence=0.91,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-8765432109"),
            LinkedIdentifier(type="upi_id", value="darkfund@ybl"),
        ],
        geolocation=GeoLocation(latitude=18.5204, longitude=73.8567, city="Pune", state="Maharashtra"),
        red_flags=[
            RedFlagEvidence(
                flag="Narcotics bureau impersonation",
                excerpt="This is the Narcotics Control Bureau, we found drugs in your name",
                severity=RiskLevel.CRITICAL,
                reasoning="NCB does not contact citizens by phone regarding drug seizures. This is a fear-based coercion tactic.",
            ),
            RedFlagEvidence(
                flag="Same UPI ID as Campaign cluster",
                excerpt="Send ₹1,80,000 to darkfund@ybl",
                severity=RiskLevel.HIGH,
                reasoning="This UPI ID has appeared in multiple cases, confirming coordinated fraud.",
            ),
        ],
        recommended_action="Hang up. No government agency demands payments via UPI.",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T16:45:00Z",
                action=CustodyAction.INGESTED,
                module="call_recorder",
                detail="Voice call transcript from automated recording",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T16:45:03Z",
                action=CustodyAction.CLASSIFIED,
                module="digital_arrest_classifier",
                detail="Classified as digital_arrest_impersonation (confidence: 0.91)",
            ),
        ],
    ))

    ingest_case(Case(
        case_id="CASE-DA004",
        timestamp="2026-07-08T17:30:00Z",
        source_module="digital_arrest_classifier",
        raw_input_reference="sha256:m3n4o5p6...transcript_cbi_04",
        risk_score=90,
        risk_level=RiskLevel.CRITICAL,
        threat_type="digital_arrest_impersonation",
        threat_subtype="Fake Supreme Court Order",
        confidence=0.89,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-9876543210"),
            LinkedIdentifier(type="upi_id", value="clearancefund@paytm"),
        ],
        geolocation=GeoLocation(latitude=19.2183, longitude=72.9781, city="Thane", state="Maharashtra"),
        red_flags=[
            RedFlagEvidence(
                flag="Fake court order reference",
                excerpt="Supreme Court has issued a non-bailable warrant against you",
                severity=RiskLevel.CRITICAL,
                reasoning="Courts do not issue warrants over phone calls. This is a psychological pressure tactic.",
            ),
        ],
        recommended_action="Disconnect. Verify with a lawyer. File complaint at cybercrime.gov.in.",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T17:30:00Z",
                action=CustodyAction.INGESTED,
                module="sms_gateway",
                detail="Transcript received",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T17:30:01Z",
                action=CustodyAction.CLASSIFIED,
                module="digital_arrest_classifier",
                detail="Classified with 0.89 confidence",
            ),
        ],
    ))

    # ════════════════════════════════════════════════════════════════════════
    # CAMPAIGN 2: "UPI Cashback Phishing Network"
    # 3 cases sharing phone +91-7654321098 and similar UPI patterns
    # ════════════════════════════════════════════════════════════════════════

    ingest_case(Case(
        case_id="CASE-UPI001",
        timestamp="2026-07-08T12:00:00Z",
        source_module="upi_fraud_detector",
        raw_input_reference="sha256:q7r8s9t0...sms_cashback_01",
        risk_score=88,
        risk_level=RiskLevel.HIGH,
        threat_type="upi_payment_fraud",
        threat_subtype="Fake Cashback Scam",
        confidence=0.92,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-7654321098"),
            LinkedIdentifier(type="upi_id", value="rewards@axisbank"),
        ],
        geolocation=GeoLocation(latitude=28.7041, longitude=77.1025, city="Delhi", state="Delhi"),
        red_flags=[
            RedFlagEvidence(
                flag="Fake cashback promise",
                excerpt="Congratulations! You won ₹5000 PhonePe cashback",
                severity=RiskLevel.HIGH,
                reasoning="Unsolicited cashback messages from unknown numbers are a common phishing vector.",
            ),
            RedFlagEvidence(
                flag="UPI PIN solicitation",
                excerpt="Enter your UPI PIN to receive the cashback",
                severity=RiskLevel.CRITICAL,
                reasoning="UPI PINs are ONLY required to SEND money, never to receive. This is the extraction method.",
            ),
        ],
        recommended_action="Do not enter any UPI PIN. Block the sender. Report to your bank.",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T12:00:00Z",
                action=CustodyAction.INGESTED,
                module="sms_scanner",
                detail="SMS intercepted by spam filter",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T12:00:01Z",
                action=CustodyAction.CLASSIFIED,
                module="upi_fraud_detector",
                detail="Classified as upi_payment_fraud (confidence: 0.92)",
            ),
        ],
    ))

    ingest_case(Case(
        case_id="CASE-UPI002",
        timestamp="2026-07-08T13:15:00Z",
        source_module="upi_fraud_detector",
        raw_input_reference="sha256:u1v2w3x4...sms_cashback_02",
        risk_score=85,
        risk_level=RiskLevel.HIGH,
        threat_type="upi_payment_fraud",
        threat_subtype="QR Code Payment Scam",
        confidence=0.89,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-7654321098"),
            LinkedIdentifier(type="upi_id", value="rewards@axisbank"),
            LinkedIdentifier(type="email", value="cashback.india@gmail.com"),
        ],
        geolocation=GeoLocation(latitude=28.4595, longitude=77.0266, city="Gurgaon", state="Haryana"),
        red_flags=[
            RedFlagEvidence(
                flag="QR code payment redirect",
                excerpt="Scan this QR code to claim your ₹3000 reward",
                severity=RiskLevel.HIGH,
                reasoning="QR codes from unknown sources often redirect to payment collection pages.",
            ),
        ],
        recommended_action="Never scan QR codes from unknown messages. Report to 1930.",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T13:15:00Z",
                action=CustodyAction.INGESTED,
                module="sms_scanner",
                detail="SMS received and flagged",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T13:15:01Z",
                action=CustodyAction.CLASSIFIED,
                module="upi_fraud_detector",
                detail="Classified as upi_payment_fraud (confidence: 0.89)",
            ),
        ],
    ))

    ingest_case(Case(
        case_id="CASE-UPI003",
        timestamp="2026-07-08T14:50:00Z",
        source_module="upi_fraud_detector",
        raw_input_reference="sha256:y5z6a7b8...sms_cashback_03",
        risk_score=82,
        risk_level=RiskLevel.HIGH,
        threat_type="upi_payment_fraud",
        threat_subtype="Fake Refund Scam",
        confidence=0.87,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-7654321098"),
            LinkedIdentifier(type="upi_id", value="refunddesk@kotak"),
        ],
        geolocation=GeoLocation(latitude=28.5355, longitude=77.3910, city="Noida", state="Uttar Pradesh"),
        red_flags=[
            RedFlagEvidence(
                flag="Fake refund process",
                excerpt="Your refund of ₹7,499 is pending. Enter UPI PIN to complete",
                severity=RiskLevel.HIGH,
                reasoning="Refunds are processed automatically by merchants. No PIN entry is required to receive refunds.",
            ),
        ],
        recommended_action="Check your original transaction in your banking app. Do not enter any PIN.",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T14:50:00Z",
                action=CustodyAction.INGESTED,
                module="sms_scanner",
                detail="SMS flagged by keyword filter",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T14:50:01Z",
                action=CustodyAction.CLASSIFIED,
                module="upi_fraud_detector",
                detail="Classified as upi_payment_fraud (confidence: 0.87)",
            ),
        ],
    ))

    # ════════════════════════════════════════════════════════════════════════
    # STANDALONE CASES (not part of any campaign)
    # ════════════════════════════════════════════════════════════════════════

    ingest_case(Case(
        case_id="CASE-PH001",
        timestamp="2026-07-08T10:30:00Z",
        source_module="phishing_detector",
        raw_input_reference="sha256:c9d0e1f2...sms_phishing_01",
        risk_score=78,
        risk_level=RiskLevel.HIGH,
        threat_type="phishing_credential_theft",
        threat_subtype="Bank KYC Phishing",
        confidence=0.88,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-6543210987"),
            LinkedIdentifier(type="ip_address", value="103.21.58.42"),
        ],
        geolocation=GeoLocation(latitude=12.9716, longitude=77.5946, city="Bangalore", state="Karnataka"),
        red_flags=[
            RedFlagEvidence(
                flag="Fake KYC update urgency",
                excerpt="Your HDFC bank account will be suspended if KYC not updated within 24 hours",
                severity=RiskLevel.HIGH,
                reasoning="Banks provide KYC deadlines through official app notifications, not SMS with external links.",
            ),
            RedFlagEvidence(
                flag="Suspicious domain",
                excerpt="Visit hdfc-netbanking-update.info to complete verification",
                severity=RiskLevel.HIGH,
                reasoning="Domain 'hdfc-netbanking-update.info' is not an official HDFC domain. This is a phishing site.",
            ),
        ],
        recommended_action="Do not click links. Visit hdfcbank.com directly. Report to bank.",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T10:30:00Z",
                action=CustodyAction.INGESTED,
                module="sms_scanner",
                detail="SMS intercepted",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T10:30:01Z",
                action=CustodyAction.CLASSIFIED,
                module="phishing_detector",
                detail="Classified as phishing_credential_theft (confidence: 0.88)",
            ),
        ],
    ))

    ingest_case(Case(
        case_id="CASE-CU001",
        timestamp="2026-07-08T11:15:00Z",
        source_module="courier_scam_detector",
        raw_input_reference="sha256:g3h4i5j6...call_courier_01",
        risk_score=82,
        risk_level=RiskLevel.HIGH,
        threat_type="courier_customs_scam",
        threat_subtype="Fake Customs Seizure",
        confidence=0.85,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-5432109876"),
        ],
        geolocation=GeoLocation(latitude=13.0827, longitude=80.2707, city="Chennai", state="Tamil Nadu"),
        red_flags=[
            RedFlagEvidence(
                flag="Fake parcel seizure",
                excerpt="Your FedEx parcel has been seized at customs for containing illegal substances",
                severity=RiskLevel.HIGH,
                reasoning="Courier companies and customs do not contact individuals by phone about seized parcels.",
            ),
            RedFlagEvidence(
                flag="Demand for payment to release",
                excerpt="Pay ₹45,000 clearance fee to avoid prosecution",
                severity=RiskLevel.CRITICAL,
                reasoning="No legitimate authority demands clearance fees via phone calls.",
            ),
        ],
        recommended_action="Hang up. Check parcel status on official courier website only.",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T11:15:00Z",
                action=CustodyAction.INGESTED,
                module="call_recorder",
                detail="Call transcript from automated voice analysis",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T11:15:02Z",
                action=CustodyAction.CLASSIFIED,
                module="courier_scam_detector",
                detail="Classified as courier_customs_scam (confidence: 0.85)",
            ),
        ],
    ))

    ingest_case(Case(
        case_id="CASE-LF001",
        timestamp="2026-07-08T09:00:00Z",
        source_module="financial_fraud_detector",
        raw_input_reference="sha256:k7l8m9n0...msg_investment_01",
        risk_score=72,
        risk_level=RiskLevel.HIGH,
        threat_type="loan_or_investment_fraud",
        threat_subtype="Crypto Investment Scam",
        confidence=0.80,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-4321098765"),
            LinkedIdentifier(type="email", value="cryptopro.invest@telegram.me"),
        ],
        geolocation=GeoLocation(latitude=17.3850, longitude=78.4867, city="Hyderabad", state="Telangana"),
        red_flags=[
            RedFlagEvidence(
                flag="Guaranteed profit claims",
                excerpt="Guaranteed 300% returns in 30 days on crypto investment",
                severity=RiskLevel.MEDIUM,
                reasoning="No legitimate investment can guarantee fixed returns. This is a classic Ponzi/pump-and-dump indicator.",
            ),
            RedFlagEvidence(
                flag="Telegram group recruitment",
                excerpt="Join our VIP Telegram channel for exclusive trading signals",
                severity=RiskLevel.MEDIUM,
                reasoning="Telegram-based investment groups are a major distribution channel for financial fraud in India.",
            ),
        ],
        recommended_action="Do not invest. Block the number. Report to SEBI (sebi.gov.in).",
        chain_of_custody=[
            ChainOfCustodyEntry(
                timestamp="2026-07-08T09:00:00Z",
                action=CustodyAction.INGESTED,
                module="sms_scanner",
                detail="WhatsApp message forwarded by user",
            ),
            ChainOfCustodyEntry(
                timestamp="2026-07-08T09:00:02Z",
                action=CustodyAction.CLASSIFIED,
                module="financial_fraud_detector",
                detail="Classified as loan_or_investment_fraud (confidence: 0.80)",
            ),
        ],
    ))

    # ════════════════════════════════════════════════════════════════════════
    # CAMPAIGN 3: "Coordinated Courier & Digital Arrest Extortion Ring" (Dense Cluster)
    # 5 cases linking phone, device, IP, and counterfeit serials
    # ════════════════════════════════════════════════════════════════════════

    ingest_case(Case(
        case_id="CASE-CR001",
        timestamp="2026-07-08T10:00:00Z",
        source_module="courier_scam_detector",
        raw_input_reference="sha256:1a2b3c4d...courier_scam_01",
        risk_score=85,
        risk_level=RiskLevel.HIGH,
        threat_type="courier_customs_scam",
        threat_subtype="Narcotics Seizure Extortion",
        confidence=0.88,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-9988776655"),
            LinkedIdentifier(type="upi_id", value="narcoticsfees@icici"),
        ],
        geolocation=GeoLocation(latitude=18.5204, longitude=73.8567, city="Pune", state="Maharashtra"),
        red_flags=[
            RedFlagEvidence(flag="Seizure threat", excerpt="drugs found in your package", severity=RiskLevel.HIGH, reasoning="Coercion via seizure threat.")
        ],
        recommended_action="Do not pay. Ignore callers claim.",
        chain_of_custody=[ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="sms", detail="Ingested")]
    ))

    ingest_case(Case(
        case_id="CASE-CR002",
        timestamp="2026-07-08T10:45:00Z",
        source_module="digital_arrest_classifier",
        raw_input_reference="sha256:2b3c4d5e...arrest_02",
        risk_score=92,
        risk_level=RiskLevel.CRITICAL,
        threat_type="digital_arrest_impersonation",
        threat_subtype="Fake Police Inspector",
        confidence=0.91,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-9988776655"),
            LinkedIdentifier(type="device_fingerprint", value="dev_sec_fingerprint_abc999"),
        ],
        geolocation=GeoLocation(latitude=19.0760, longitude=72.8777, city="Mumbai", state="Maharashtra"),
        red_flags=[
            RedFlagEvidence(flag="Immediate UI pressure", excerpt="stay on Skype call", severity=RiskLevel.CRITICAL)
        ],
        recommended_action="Disconnect Skype. Report to cybercrime.gov.in.",
        chain_of_custody=[ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="voice", detail="WhatsApp Record")]
    ))

    ingest_case(Case(
        case_id="CASE-CR003",
        timestamp="2026-07-08T11:30:00Z",
        source_module="digital_arrest_classifier",
        raw_input_reference="sha256:3c4d5e6f...arrest_03",
        risk_score=94,
        risk_level=RiskLevel.CRITICAL,
        threat_type="digital_arrest_impersonation",
        threat_subtype="Fake Court Order",
        confidence=0.93,
        linked_identifiers=[
            LinkedIdentifier(type="device_fingerprint", value="dev_sec_fingerprint_abc999"),
            LinkedIdentifier(type="upi_id", value="narcoticsfees@icici"),
            LinkedIdentifier(type="ip_address", value="203.0.113.15"),
        ],
        geolocation=GeoLocation(latitude=28.6139, longitude=77.2090, city="New Delhi", state="Delhi"),
        red_flags=[
            RedFlagEvidence(flag="Fake official seal", excerpt="court order seal attached", severity=RiskLevel.CRITICAL)
        ],
        recommended_action="Block caller and ignore legal document threat.",
        chain_of_custody=[ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="voice", detail="Voice transcript")]
    ))

    ingest_case(Case(
        case_id="CASE-CR004",
        timestamp="2026-07-08T12:15:00Z",
        source_module="upi_fraud_detector",
        raw_input_reference="sha256:4d5e6f7g...refund_04",
        risk_score=78,
        risk_level=RiskLevel.HIGH,
        threat_type="upi_payment_fraud",
        threat_subtype="Fake Refund Scam",
        confidence=0.86,
        linked_identifiers=[
            LinkedIdentifier(type="ip_address", value="203.0.113.15"),
            LinkedIdentifier(type="phone", value="+91-9443210987"),
        ],
        geolocation=GeoLocation(latitude=26.9124, longitude=75.7873, city="Jaipur", state="Rajasthan"),
        red_flags=[
            RedFlagEvidence(flag="Refund OTP solicitation", excerpt="send PIN to release refund", severity=RiskLevel.HIGH)
        ],
        recommended_action="Do not scan refund QR.",
        chain_of_custody=[ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="sms", detail="SMS scan")]
    ))

    ingest_case(Case(
        case_id="CASE-CR005",
        timestamp="2026-07-08T13:00:00Z",
        source_module="counterfeit_currency_cv",
        raw_input_reference="photo_rs500_scanner_c3.jpg",
        risk_score=95,
        risk_level=RiskLevel.CRITICAL,
        threat_type="counterfeit_currency",
        threat_subtype="Rs 500 Note",
        confidence=0.94,
        linked_identifiers=[
            LinkedIdentifier(type="ip_address", value="203.0.113.15"),
            LinkedIdentifier(type="serial_number", value="7bb 440055"),
            LinkedIdentifier(type="phone", value="+91-9988776655"),
        ],
        geolocation=GeoLocation(latitude=28.6139, longitude=77.2090, city="New Delhi", state="Delhi"),
        red_flags=[
            RedFlagEvidence(flag="Static Security Thread Pattern", excerpt="no green-to-blue light shift detected", severity=RiskLevel.CRITICAL)
        ],
        recommended_action="Lodge complaint regarding fake note origin.",
        chain_of_custody=[ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="counterfeit_currency_cv", detail="Forensic CV scanner")]
    ))

    # ════════════════════════════════════════════════════════════════════════
    # STANDALONE NOISE CASES
    # ════════════════════════════════════════════════════════════════════════

    ingest_case(Case(
        case_id="CASE-NS001",
        timestamp="2026-07-08T08:00:00Z",
        source_module="phishing_detector",
        raw_input_reference="sha256:5e6f...job_scam",
        risk_score=68,
        risk_level=RiskLevel.MEDIUM,
        threat_type="phishing_credential_theft",
        threat_subtype="Fake Telegram Job",
        confidence=0.74,
        linked_identifiers=[
            LinkedIdentifier(type="phone", value="+91-8888777766"),
            LinkedIdentifier(type="email", value="careers-check@yahoo.com"),
        ],
        geolocation=GeoLocation(latitude=22.5726, longitude=88.3639, city="Kolkata", state="West Bengal"),
        red_flags=[RedFlagEvidence(flag="Advance fee request", excerpt="deposit ₹2000 registration fee", severity=RiskLevel.MEDIUM)],
        recommended_action="Do not pay job registration fees.",
        chain_of_custody=[ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="sms", detail="SMS scan")]
    ))

    ingest_case(Case(
        case_id="CASE-NS002",
        timestamp="2026-07-08T08:30:00Z",
        source_module="upi_fraud_detector",
        raw_input_reference="sha256:6f7g...furniture_scam",
        risk_score=74,
        risk_level=RiskLevel.HIGH,
        threat_type="upi_payment_fraud",
        threat_subtype="OLX Marketplace Scam",
        confidence=0.82,
        linked_identifiers=[
            LinkedIdentifier(type="upi_id", value="muleseller@paytm"),
        ],
        geolocation=GeoLocation(latitude=23.0225, longitude=72.5714, city="Ahmedabad", state="Gujarat"),
        red_flags=[RedFlagEvidence(flag="Scan QR to receive", excerpt="scan QR and enter PIN to get payment", severity=RiskLevel.HIGH)],
        recommended_action="Never enter PIN for incoming transfers.",
        chain_of_custody=[ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="sms", detail="Web submission")]
    ))

    ingest_case(Case(
        case_id="CASE-NS003",
        timestamp="2026-07-08T09:15:00Z",
        source_module="phishing_detector",
        raw_input_reference="sha256:7g8h...otp_compromise",
        risk_score=80,
        risk_level=RiskLevel.HIGH,
        threat_type="phishing_credential_theft",
        threat_subtype="Bank OTP Phishing",
        confidence=0.85,
        linked_identifiers=[
            LinkedIdentifier(type="device_fingerprint", value="dev_sec_fingerprint_noise888"),
        ],
        geolocation=GeoLocation(latitude=26.8467, longitude=80.9462, city="Lucknow", state="Uttar Pradesh"),
        red_flags=[RedFlagEvidence(flag="Sudden OTP demand", excerpt="share OTP sent to your phone", severity=RiskLevel.HIGH)],
        recommended_action="Do not sharing banking transaction OTPs.",
        chain_of_custody=[ChainOfCustodyEntry(action=CustodyAction.INGESTED, module="sms", detail="System intercept")]
    ))

    print(f"✅ Seeded 18 cases. Correlation engine has detected campaign clusters.")

