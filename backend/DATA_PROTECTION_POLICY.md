# ScamShield Data Protection Policy
## Alignment with India's Digital Personal Data Protection Act, 2023

### 1. Data We Collect

| Data Type | Source | Purpose | Sensitivity |
|-----------|--------|---------|-------------|
| Phone numbers | WhatsApp/Voice reports | Identifier correlation | High |
| Message content | Citizen-reported text | Scam classification | High |
| Approximate location (city/district) | Derived from area code or voluntary input | Hotspot mapping | Medium |
| Voice recordings | Voice hotline (Twilio) | Transcription for classification | High |
| Currency images | WhatsApp photo uploads | Counterfeit detection | Low |
| Device fingerprints | Extracted from scam messages | Campaign correlation | Medium |

### 2. What We Do NOT Collect
- **Precise GPS location** without explicit consent
- **Aadhaar, PAN, or bank account numbers** of reporting citizens
- **Identity documents** or biometric data
- **Browsing history** or device contacts

### 3. Data Retention Policy

| Data Category | Retention Period | Justification |
|--------------|-----------------|---------------|
| Active case data | 2 years from case closure | Standard law enforcement retention |
| Voice recordings | 90 days after transcription | Deleted after NLP extraction |
| WhatsApp images | 30 days after analysis | Retained only for counterfeit verification appeals |
| System logs | 1 year | Operational monitoring and audit compliance |
| Anonymized statistics | Indefinite | Trend analysis and model improvement |

### 4. DPDPA 2023 Compliance

**Section 4 (Consent):** Citizens who call the hotline or message WhatsApp are voluntarily reporting suspected fraud. Their consent is implicit in the act of reporting. A disclaimer is played/sent at first interaction.

**Section 5 (Purpose Limitation):** Data is used exclusively for fraud detection, law enforcement intelligence, and system improvement. No secondary commercial use.

**Section 8 (Data Principal Rights):**
- Citizens can request deletion of their report data via the hotline or WhatsApp
- A data deletion request triggers immediate removal from active correlation
- Anonymized aggregate statistics are retained

**Section 9 (Data Fiduciary Obligations):**
- All data is encrypted at rest (AES-256) and in transit (TLS 1.3)
- Access is role-gated (viewer/analyst/admin) with audit logging
- No data is shared with third parties without judicial authorization

**Section 17 (Exemption for Law Enforcement):** ScamShield operates under law enforcement authorization for fraud detection. Case data may be retained beyond standard deletion timelines if part of an active investigation, per Section 17(2)(a).

### 5. Data Processing Architecture

```
Citizen Report → TLS Encrypted → Input Validation → PII Minimization →
  → Classification Engine (no PII stored in model) → 
  → Case Database (encrypted, access-controlled) →
  → Intelligence Dashboard (role-gated)
```

### 6. Breach Notification
In the event of a data breach, the Data Protection Board of India will be notified within 72 hours per DPDPA Section 8(6). Affected data principals will be informed of the scope and remediation steps.

---
*This policy is maintained by the ScamShield development team and reviewed quarterly.*
*Last updated: July 2026*
