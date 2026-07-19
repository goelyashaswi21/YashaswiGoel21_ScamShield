# ScamShield Fraud Classifier — Dataset Card

## Overview
| Property | Value |
|---|---|
| **Total Examples** | 540 |
| **Train / Val / Test Split** | 378 / 81 / 81 (70/15/15) |
| **Categories** | 8 (7 scam types + legitimate) |
| **Languages** | English, Hinglish (Hindi-English code-mixed) |
| **Provenance** | 100% synthetic (see methodology below) |

## Category Distribution
| Category | Count | % |
|---|---|---|
| digital_arrest_impersonation | 60 | 11.1% |
| upi_payment_fraud | 60 | 11.1% |
| phishing_credential_theft | 60 | 11.1% |
| courier_customs_scam | 60 | 11.1% |
| loan_or_investment_fraud | 60 | 11.1% |
| counterfeit_currency | 60 | 11.1% |
| job_or_lottery_scam | 60 | 11.1% |
| legitimate | 120 | 22.2% |

> [!NOTE]
> Legitimate class is intentionally over-represented (2x) to enable meaningful
> False Positive Rate measurement, which is the single most critical metric
> for a citizen-facing tool.

## Methodology

### Seed Templates
- **30 unique seed templates per scam category** crafted from:
  - I4C (Indian Cyber Crime Coordination Centre) published advisory patterns
  - Publicly documented scam scripts from news reports (NDTV, Times of India, 
    The Hindu cybercrime coverage 2023-2026)
  - Reserve Bank of India fraud awareness advisories
  - Cybercrime.gov.in published case patterns
- **60 unique legitimate message templates** covering: bank transaction alerts,
  delivery notifications, personal conversations, utility bills, appointment
  reminders, and casual Hinglish chat.

### Augmentation Strategy
Each seed template contains placeholders (`{NAME}`, `{AMOUNT}`, `{CITY}`, 
`{BANK}`, `{UPI}`, `{PHONE}`) that are randomly substituted from curated pools
of realistic Indian values. Each template is augmented twice (2x), producing
2 unique variants per seed.

Additionally, 30% of generated examples receive **noise injection**:
- Hinglish code-mixing (e.g., "transfer" → "bhejo", "immediately" → "turant")
- Common SMS abbreviations ("please" → "plz", "your" → "ur")

### Split Protocol
- Random shuffle with fixed seed (`random.seed(42)`) for reproducibility
- **Training set** (70%): Available for prompt engineering iteration
- **Validation set** (15%): For tuning classification thresholds
- **Held-out Test set** (15%): **Never examined during development** — used
  only for final reported metrics

## Known Limitations

> [!WARNING]
> **These limitations should be disclosed honestly in any presentation.**

1. **100% synthetic data**: All examples are LLM/template-generated, not 
   collected from real victim interactions. Real-world scam messages may have
   patterns, emotional cues, and formatting not captured here.

2. **English/Hinglish only**: No pure Hindi, Bengali, Tamil, or other 
   regional language examples. Real deployment would require multilingual 
   evaluation.

3. **No adversarial examples**: The dataset does not include deliberately 
   crafted adversarial inputs designed to evade the classifier. Real 
   attackers actively modify scripts to avoid detection.

4. **Limited legitimate diversity**: 60 templates may not represent the 
   full range of legitimate messages Indian citizens receive. Banking 
   transaction alerts, government notifications, and personal messages 
   have enormous variety.

5. **Temporal bias**: Templates reflect scam patterns known as of mid-2026.
   Scam tactics evolve rapidly; new patterns (AI voice cloning, deepfake
   video calls) are not represented.

6. **No multi-turn conversation**: All examples are single messages. Real 
   digital arrest scams unfold over extended conversations where context 
   accumulation is critical.

## Evaluation Metrics Reported
- Per-class Precision, Recall, F1-Score
- Macro-averaged Precision, Recall, F1
- Overall Accuracy
- **False Positive Rate on legitimate messages** (critical deployment metric)
- Confusion Matrix

## File Structure
```
backend/evaluation/
├── generate_dataset.py   # Dataset generation script
├── evaluate.py           # Evaluation harness  
├── dataset.jsonl         # Full dataset (540 examples)
├── train.jsonl           # Training split (378 examples)
├── val.jsonl             # Validation split (81 examples)
├── test.jsonl            # Held-out test split (81 examples)
├── eval_results.json     # Computed evaluation results
└── DATASET_CARD.md       # This file
```

## Citation
If referencing this dataset in presentations or documentation:
> ScamShield Synthetic Fraud Detection Dataset v1.0 (2026). 
> Generated for the ET-AI Hackathon Digital Public Safety challenge.
> 540 labeled examples across 8 categories. Synthetic augmentation 
> from public cybercrime advisory patterns.
