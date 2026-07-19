"""
ScamShield Evaluation Harness (Standalone)
==========================================
Self-contained evaluation script that does NOT depend on FastAPI or
the running backend server. Embeds the offline heuristic classifier
directly for reproducible, dependency-free evaluation.

Usage:
    python backend/evaluation/evaluate.py
"""

import json
import os
import sys
from pathlib import Path
from collections import defaultdict

# ─── Standalone Offline Heuristic Classifier ──────────────────────────────
# This is a direct copy of the keyword-based offline fallback from
# backend/routers/analyze.py, extracted here to avoid any external deps.

import sys
from pathlib import Path

# Add backend to path so we can import the prefilter
ROOT = Path(__file__).resolve().parent.parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.evaluation.prefilter import is_benign_prefilter

def classify_offline(text: str) -> dict:
    """Classify a message using keyword heuristics. Returns dict with scam_type, risk_level, risk_score, confidence."""
    
    # 1. Check pre-filter first
    is_benign, conf, _ = is_benign_prefilter(text)
    if is_benign:
        return {"scam_type": "none_detected", "risk_level": "low", "risk_score": 8, "confidence": conf * 100}
        
    t = text.lower()
    
    def match_score(kws, text):
        matches = sum(1 for k in kws if k in text)
        if matches == 0: return 0
        if matches == 1: return 75
        if matches == 2: return 90
        return 98

    # --- digital_arrest_impersonation (highest priority) ---
    da_kw = ["digital arrest", "cbi", "arrest warrant", "money laundering", "police station",
             "sub-inspector", "non-bailable", "narcotics control", "enforcement directorate",
             "ncrb", "under surveillance", "disconnect this call", "digital detention",
             "investigating officer", "nia", "court order", "pmla", "fir darj",
             "cyber crime branch", "digitally arrest", "sim card", "skype call",
             "fake cbi", "immigration department", "passport block", "hawala",
             "bank accounts are being frozen", "crime scene", "crime branch"]
    
    da_score = match_score(da_kw, t)
    if da_score > 0:
        return {"scam_type": "digital_arrest_impersonation", "risk_level": "critical", "risk_score": 95, "confidence": da_score}

    # --- courier_customs_scam (high priority) ---
    courier_kw = ["parcel", "courier", "fedex", "bluedart", "seized", "customs",
                  "contraband", "package held", "dhl", "drugs", "narcotics",
                  "clearance fee", "customs duty", "speed post", "illegal substances",
                  "seized at", "detained", "ekart", "delhivery", "meesho",
                  "import laws", "explosive", "intercept", "clearance@"]
    courier_score = match_score(courier_kw, t)
    if courier_score > 0:
        return {"scam_type": "courier_customs_scam", "risk_level": "high", "risk_score": 82, "confidence": courier_score}

    # --- counterfeit_currency (high priority) ---
    ctf_kw = ["counterfeit", "fake currency", "fake note", "500 rupee note",
              "2000 note", "security thread", "watermark", "printing master",
              "undetectable", "duplicate note", "duplicate currency",
              "counterfeit", "printing equipment", "pen test", "prop money",
              "serial number", "nfc chip", "color shifting ink",
              "asli jaisi", "atm quality", "machine readable",
              "fake rs", "bank test", "cotton-linen", "printing", "batch", "rbi specification"]
    ctf_score = match_score(ctf_kw, t)
    if ctf_score > 0:
        return {"scam_type": "counterfeit_currency", "risk_level": "critical", "risk_score": 90, "confidence": ctf_score}

    # --- job_or_lottery_scam (medium priority, before UPI) ---
    job_kw = ["you won", "lucky draw", "registration fee", "kbc",
              "work-from-home", "work from home", "data entry", "no experience",
              "hiring", "lottery", "selected for",
              "pay registration", "training fee", "joining fee",
              "millionth user", "lucky winner", "prize",
              "visa processing", "id card", "typing job",
              "survey job", "delivery partner", "background check fee",
              "cabin crew", "writing reviews", "/review"]
    job_score = match_score(job_kw, t)
    if job_score > 0:
        return {"scam_type": "job_or_lottery_scam", "risk_level": "high", "risk_score": 72, "confidence": job_score}

    # --- loan_or_investment_fraud (medium priority) ---
    loan_kw = ["guaranteed returns", "300%", "crypto", "trading", "invest",
               "binary options", "double your money", "passive income", "risk-free",
               "pre-approved loan", "0% interest", "no documents", "sebi registered",
               "forex", "mutual fund", "ipo", "mining", "mlm", "ponzi",
               "chit fund", "farmland", "nft", "angel investment", "daily profit",
               "5x returns", "telegram channel",
               "guaranteed profit", "processing fee", "p2p lending"]
    loan_score = match_score(loan_kw, t)
    if loan_score > 0:
        return {"scam_type": "loan_or_investment_fraud", "risk_level": "high", "risk_score": 75, "confidence": loan_score}

    # --- phishing_credential_theft (medium priority) ---
    phish_kw = ["kyc", "pan card", "netbanking", "deactivated",
                "click here", "account will be", "password", "blocked", 
                "reactivate", "credentials", "epf", "digilocker", "irctc", 
                "nominee", "cibil", ".info", ".co.in", "-verify", "-update", 
                "-secure", "-recovery", "tax refund", "aadhaar link", 
                "re-verification", "account compromised"]
    phish_score = match_score(phish_kw, t)
    # Check for legit bank patterns like OTP that shouldn't trigger, though prefilter gets most
    if phish_score > 0 and not ("otp" in t and "do not share" in t): 
        return {"scam_type": "phishing_credential_theft", "risk_level": "high", "risk_score": 78, "confidence": phish_score}

    # --- upi_payment_fraud (lowest priority, very greedy keywords) ---
    upi_kw = ["upi pin", "cashback", "phonepe", "enter pin", "scan qr", "qr code",
              "receive money", "collect request", "gpay reward", "scratch card",
              "mpin", "send pin", "google pay", "paytm", "bhim",
              "pin to receive", "pin daal", "pin enter",
              "lottery mila", "recharge", "voucher", "cred reward"]
    upi_score = match_score(upi_kw, t)
    if upi_score > 0:
        return {"scam_type": "upi_payment_fraud", "risk_level": "high", "risk_score": 85, "confidence": upi_score}

    # If it falls through and has broad keywords
    if "earn" in t or "salary" in t or "refund" in t or "claim" in t:
        # These are too broad without other context
        pass

    # --- legitimate (default) ---
    return {"scam_type": "none_detected", "risk_level": "low", "risk_score": 8, "confidence": 99}


# ─── Label Mapping ────────────────────────────────────────────────────────
CLASSIFIER_TO_LABEL = {
    "digital_arrest_impersonation": "digital_arrest_impersonation",
    "upi_payment_fraud": "upi_payment_fraud",
    "phishing_credential_theft": "phishing_credential_theft",
    "courier_customs_scam": "courier_customs_scam",
    "loan_or_investment_fraud": "loan_or_investment_fraud",
    "counterfeit_currency": "counterfeit_currency",
    "job_or_lottery_scam": "job_or_lottery_scam",
    "none_detected": "legitimate",
}

ALL_LABELS = [
    "digital_arrest_impersonation",
    "upi_payment_fraud",
    "phishing_credential_theft",
    "courier_customs_scam",
    "loan_or_investment_fraud",
    "counterfeit_currency",
    "job_or_lottery_scam",
    "legitimate",
]

def normalize_prediction(scam_type: str) -> str:
    st = scam_type.lower().strip()
    if st in CLASSIFIER_TO_LABEL:
        return CLASSIFIER_TO_LABEL[st]
    for key, val in CLASSIFIER_TO_LABEL.items():
        if key in st or st in key:
            return val
    return "legitimate"


def run_evaluation():
    test_path = Path(__file__).parent / "test.jsonl"
    if not test_path.exists():
        print("❌ test.jsonl not found. Run generate_dataset.py first.")
        return

    with open(test_path) as f:
        test_data = [json.loads(line) for line in f]

    print(f"\n{'='*70}")
    print(f"  ScamShield Classifier Evaluation — {len(test_data)} test examples")
    print(f"  Mode: Offline Heuristic Classifier (keyword-based)")
    print(f"{'='*70}\n")

    confusion = defaultdict(lambda: defaultdict(int))
    results = []

    for i, row in enumerate(test_data):
        text = row["text"]
        true_label = row["label"]

        res = classify_offline(text)
        pred_label = normalize_prediction(res["scam_type"])
        conf = res.get("confidence", 0)

        confusion[true_label][pred_label] += 1
        results.append({"true": true_label, "pred": pred_label, "correct": true_label == pred_label, "confidence": conf})

        if (i + 1) % 20 == 0:
            print(f"  Evaluated {i+1}/{len(test_data)}...")

    # ─── Per-class Metrics ────────────────────────────────────────────────
    print(f"\n{'─'*70}")
    print(f"  PER-CLASS METRICS")
    print(f"{'─'*70}")
    print(f"  {'Category':<35} {'Prec':>6} {'Rec':>6} {'F1':>6} {'Support':>8}")
    print(f"  {'─'*35} {'─'*6} {'─'*6} {'─'*6} {'─'*8}")

    total_correct = sum(1 for r in results if r["correct"])
    total = len(results)

    macro_p, macro_r, macro_f1 = 0, 0, 0
    n_classes = 0

    for label in ALL_LABELS:
        tp = confusion[label].get(label, 0)
        fp = sum(confusion[other].get(label, 0) for other in ALL_LABELS if other != label)
        fn = sum(confusion[label].get(other, 0) for other in ALL_LABELS if other != label)
        support = tp + fn

        precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = 2 * precision * recall / (precision + recall) if (precision + recall) > 0 else 0.0

        macro_p += precision
        macro_r += recall
        macro_f1 += f1
        n_classes += 1

        print(f"  {label:<35} {precision:>6.2f} {recall:>6.2f} {f1:>6.2f} {support:>8}")

    macro_p /= n_classes
    macro_r /= n_classes
    macro_f1 /= n_classes
    accuracy = total_correct / total if total > 0 else 0

    print(f"  {'─'*35} {'─'*6} {'─'*6} {'─'*6} {'─'*8}")
    print(f"  {'MACRO AVERAGE':<35} {macro_p:>6.2f} {macro_r:>6.2f} {macro_f1:>6.2f} {total:>8}")
    print(f"\n  Overall Accuracy: {accuracy:.2%} ({total_correct}/{total})")

    # ─── FPR on Legitimate ────────────────────────────────────────────────
    legit_true = sum(1 for r in results if r["true"] == "legitimate")
    legit_fp = sum(1 for r in results if r["true"] == "legitimate" and r["pred"] != "legitimate")
    fpr = legit_fp / legit_true if legit_true > 0 else 0
    print(f"  False Positive Rate (legit → flagged as scam): {fpr:.2%} ({legit_fp}/{legit_true})")

    # ─── Confusion Matrix ─────────────────────────────────────────────────
    print(f"\n{'─'*70}")
    print(f"  CONFUSION MATRIX (rows=true, cols=predicted)")
    print(f"{'─'*70}")

    short = {
        "digital_arrest_impersonation": "dig_arr",
        "upi_payment_fraud": "upi_frd",
        "phishing_credential_theft": "phish",
        "courier_customs_scam": "courier",
        "loan_or_investment_fraud": "loan",
        "counterfeit_currency": "ctfeit",
        "job_or_lottery_scam": "job_lot",
        "legitimate": "legit",
    }

    header = "  TRUE\\PRED  " + " ".join(f"{short[l]:>7}" for l in ALL_LABELS)
    print(header)
    for true_label in ALL_LABELS:
        row = f"  {short[true_label]:<10} "
        for pred_label in ALL_LABELS:
            count = confusion[true_label].get(pred_label, 0)
            row += f" {count:>7}"
        print(row)

    # ─── Save Results ─────────────────────────────────────────────────────
    out_path = Path(__file__).parent / "eval_results.json"
    with open(out_path, "w") as f:
        json.dump({
            "accuracy": round(accuracy, 4),
            "macro_precision": round(macro_p, 4),
            "macro_recall": round(macro_r, 4),
            "macro_f1": round(macro_f1, 4),
            "fpr_legitimate": round(fpr, 4),
            "total_examples": total,
            "total_correct": total_correct,
            "per_example": results,
        }, f, indent=2)
    print(f"\n  📁 Full results saved to {out_path}")
    print(f"{'='*70}\n")


if __name__ == "__main__":
    run_evaluation()
