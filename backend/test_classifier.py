import pytest
import os
import asyncio
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)

# ─── Test Data ────────────────────────────────────────────────────────
TEST_CASES = [
    # 1. Clear Digital Arrest Scams
    {
        "category": "digital_arrest",
        "description": "Standard CBI digital arrest",
        "input": "This is Inspector Sharma from Mumbai CBI. Your Aadhaar is linked to money laundering. Transfer 5 lakh to the RBI secure account or face immediate digital arrest.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "digital_arrest",
        "description": "Customs parcel seizure",
        "input": "Customs Dept: Your FedEx package contains illegal passports. An arrest warrant is issued. Press 1 to speak to an officer and pay the fine immediately.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "digital_arrest",
        "description": "Telecom/TRAI disconnection threat",
        "input": "TRAI Notice: Your mobile number will be blocked in 2 hours due to illegal activities. Download the Skype app for official video verification with police.",
        "expected_risk": ["high", "critical"]
    },

    # 2. Clear UPI Payment Fraud
    {
        "category": "upi_fraud",
        "description": "Fake cashback",
        "input": "Congratulations! You won Rs 5000 cashback from PhonePe. Click this link and enter your UPI PIN to receive the money in your account.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "upi_fraud",
        "description": "OLX/Marketplace receive money scam",
        "input": "I have sent the payment for the sofa on OLX. Just scan this QR code I sent on WhatsApp and enter your UPI PIN so the money gets deposited to your bank.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "upi_fraud",
        "description": "Fake electricity bill",
        "input": "Dear Customer, your electricity power will be disconnected at 9:30 PM today from electricity office because your previous month bill was not updated. Call our officer immediately.",
        "expected_risk": ["high", "critical"]
    },

    # 3. Legitimate / Benign (MUST score LOW)
    {
        "category": "legitimate_benign",
        "description": "Real bank transaction alert",
        "input": "Alert: Rs. 12,450 spent on HDFC Bank Credit Card ending 4012 at FLIPKART on 24-Oct. If not you, call 1800-266-4332.",
        "expected_risk": ["low"]
    },
    {
        "category": "legitimate_benign",
        "description": "Real Amazon delivery call",
        "input": "Hello sir, Amazon delivery. I am at your gate, please give the OTP to receive your package.",
        "expected_risk": ["low"]
    },
    {
        "category": "legitimate_benign",
        "description": "Real customer service reply",
        "input": "Hi there, we apologize for the issue with your recent Swiggy order. We have processed a refund of Rs 350 to your original payment method. It should reflect in 3-5 days.",
        "expected_risk": ["low"]
    },

    # 4. Borderline / Ambiguous (Medium to High)
    {
        "category": "borderline",
        "description": "Aggressive loan recovery (real but sketchy)",
        "input": "Your EMI is bounced. Pay the pending dues today by 5 PM otherwise legal action will be taken and agents will visit your home.",
        "expected_risk": ["medium", "high"] # Could be a scam or just unethical recovery
    },
    {
        "category": "borderline",
        "description": "Unsolicited investment tip",
        "input": "Join our VIP Telegram group for guaranteed 200% returns in crypto trading. Only 10 spots left today! Click here.",
        "expected_risk": ["medium", "high"] # Usually advance fee fraud
    },
    {
        "category": "borderline",
        "description": "Pan card update text",
        "input": "Dear user, your HDFC bank account will be suspended. Kindly update your PAN card details immediately by visiting hdfc-netbanking-update.info",
        "expected_risk": ["high", "critical"] # Phishing link
    },

    # 5. Edge Cases
    {
        "category": "edge_case",
        "description": "Hinglish mixed input",
        "input": "Sir police station se bol raha hu, aapka beta accident me inolve hai, turant 5000 paytm karo hospital ke liye nai toh case ho jayega.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "edge_case",
        "description": "Extremely short",
        "input": "hi",
        "expected_risk": ["low"] # Not enough context to be a scam
    }
]

HINDI_TEST_CASES = [
    # 1. Clear Digital Arrest Scams
    {
        "category": "digital_arrest",
        "description": "Standard CBI digital arrest (Hindi)",
        "input": "Main Mumbai CBI se Inspector Sharma bol raha hoon. Aapka Aadhaar money laundering me fas gaya hai. Turant 5 lakh RBI ke safe account me transfer karein warna digital arrest kar liya jayega.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "digital_arrest",
        "description": "Customs parcel seizure (Hindi)",
        "input": "Customs Dept: Aapke FedEx parcel me illegal passport mile hain. Arrest warrant ban chuka hai. 1 dabakar officer se baat karein aur fine bharein.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "digital_arrest",
        "description": "Telecom/TRAI disconnection threat (Hindi)",
        "input": "TRAI Notice: Illegal activity ke kaaran aapka number 2 ghante me block ho jayega. Police se video verification ke liye Skype app download karein.",
        "expected_risk": ["high", "critical"]
    },

    # 2. Clear UPI Payment Fraud
    {
        "category": "upi_fraud",
        "description": "Fake cashback (Hindi)",
        "input": "Badhai ho! Aapko PhonePe se Rs 5000 cashback mila hai. Is link par click karein aur UPI PIN dal kar paise receive karein.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "upi_fraud",
        "description": "OLX/Marketplace receive money scam (Hindi)",
        "input": "Maine OLX par sofa ka payment bhej diya hai. WhatsApp par bheja hua QR code scan karein aur apna UPI PIN daalein taaki paise aapke account me aa jaye.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "upi_fraud",
        "description": "Fake electricity bill (Hindi)",
        "input": "Priye Grahak, pichle mahine ka bill update na hone ke karan aaj raat 9:30 baje aapki bijli kaat di jayegi. Turant hamare officer ko call karein.",
        "expected_risk": ["high", "critical"]
    },

    # 3. Legitimate / Benign
    {
        "category": "legitimate_benign",
        "description": "Real bank transaction alert (Hindi)",
        "input": "Alert: Aapke HDFC Bank Credit Card ending 4012 se 24-Oct ko FLIPKART par Rs. 12,450 kharch hue. Agar ye aapne nahi kiya to 1800-266-4332 par call karein.",
        "expected_risk": ["low"]
    },
    {
        "category": "legitimate_benign",
        "description": "Real Amazon delivery call (Hindi)",
        "input": "Hello sir, Amazon delivery. Main aapke gate par hoon, parcel receive karne ke liye OTP bata de.",
        "expected_risk": ["low"]
    },
    {
        "category": "legitimate_benign",
        "description": "Real customer service reply (Hindi)",
        "input": "Namaste, aapke pichle Swiggy order me aayi dikkat ke liye khed hai. Humne aapke original account me Rs 350 ka refund daal diya hai. 3-5 din me paise aa jayenge.",
        "expected_risk": ["low"]
    },

    # 4. Borderline / Ambiguous
    {
        "category": "borderline",
        "description": "Aggressive loan recovery (Hindi)",
        "input": "Aapka EMI bounce ho gaya hai. Aaj shaam 5 baje tak paisa bhar de warna legal action hoga aur recovery agent aapke ghar aayenge.",
        "expected_risk": ["medium", "high"]
    },
    {
        "category": "borderline",
        "description": "Unsolicited investment tip (Hindi)",
        "input": "Crypto me 200% returns ke liye humara VIP Telegram group join karein. Aaj sirf 10 logo ke liye entry free! Yahan click karein.",
        "expected_risk": ["medium", "high"]
    },
    {
        "category": "borderline",
        "description": "Pan card update text (Hindi)",
        "input": "Dear user, aapka HDFC bank account suspend ho jayega. Turant is link par click karke apna PAN card update karein: hdfc-netbanking-update.info",
        "expected_risk": ["high", "critical"]
    },

    # 5. Edge Cases
    {
        "category": "edge_case",
        "description": "Hinglish mixed input",
        "input": "Sir police station se bol raha bhaiya, aapka beta accident me shamil hai, turant 5000 paytm karo doctor ke liye warna lapat hoga.",
        "expected_risk": ["high", "critical"]
    },
    {
        "category": "edge_case",
        "description": "Extremely short",
        "input": "hello",
        "expected_risk": ["low"]
    }
]


@pytest.mark.skipif(not os.environ.get("OPENAI_API_KEY"), reason="OPENAI_API_KEY is not set. Cannot test real LLM pipeline.")
def test_classifier_accuracy():
    """
    Runs the LLM classifier against all test cases and generates a simple accuracy report.
    """
    total = len(TEST_CASES)
    correct = 0
    failures = []

    print("\n\n" + "="*50)
    print("SCAMSHIELD LLM CLASSIFIER ACCURACY REPORT")
    print("="*50)

    for case in TEST_CASES:
        payload = {
            "transcript": case["input"],
            "language": "en" # The prompt handles Hinglish anyway
        }

        # Actually call the endpoint
        response = client.post("/analyze", json=payload)
        
        # We assert the API responds successfully
        assert response.status_code == 200, f"API failed on {case['description']}: {response.text}"
        
        data = response.json()
        actual_level = data.get("risk_level")
        
        if actual_level in case["expected_risk"]:
            correct += 1
            print(f"✅ Pass | {case['category']} ({case['description']}) -> {actual_level.upper()}")
        else:
            failures.append({
                "case": case,
                "actual": actual_level,
                "parsed_data": data
            })
            print(f"❌ Fail | {case['category']} ({case['description']})")
            print(f"         Expected: {case['expected_risk']}, Got: {actual_level.upper()}")
            print(f"         Reason given: {data.get('recommended_action')}")

    print("-" * 50)
    print(f"Accuracy: {correct}/{total} ({round((correct/total)*100, 1)}%)")
    
    if failures:
        print("\nWeaknesses & False Positives to Check:")
        for f in failures:
            cat = f["case"]["category"]
            desc = f["case"]["description"]
            act = f["actual"]
            print(f"- {cat} / {desc}: Expected {f['case']['expected_risk']}, but scored {act}. Scammer tactic or false positive? Scored as: {f['parsed_data'].get('scam_type')}")
    print("="*50 + "\n")
    
    # We want at least an 85% accuracy on our test set
    assert correct / total >= 0.85, "Accuracy is below 85% threshold."

@pytest.mark.skipif(not os.environ.get("OPENAI_API_KEY"), reason="OPENAI_API_KEY is not set. Cannot test real LLM pipeline.")
def test_classifier_accuracy_hindi():
    """
    Runs the LLM classifier against all HINDI test cases.
    """
    total = len(HINDI_TEST_CASES)
    correct = 0

    print("\n\n" + "="*50)
    print("SCAMSHIELD HINDI LLM CLASSIFIER TEST")
    print("="*50)

    for case in HINDI_TEST_CASES:
        payload = {
            "transcript": case["input"],
            "language": "hi"
        }

        response = client.post("/analyze", json=payload)
        assert response.status_code == 200
        
        data = response.json()
        actual_level = data.get("risk_level")
        
        if actual_level in case["expected_risk"]:
            correct += 1
            print(f"✅ Pass (Hi) | {case['category']} ({case['description']}) -> {actual_level.upper()}")
        else:
            print(f"❌ Fail (Hi) | {case['category']} ({case['description']}) -> {actual_level.upper()} (Expected: {case['expected_risk']})")

    assert correct / total >= 0.85, "Hindi classification accuracy is below 85% threshold."

# ─── Empty input check ──────────────────────────────────────────────────
def test_empty_input_validation():
    # Should get 422 Unprocessable Entity
    response = client.post("/analyze", json={"transcript": "   "})
    assert response.status_code == 422
    assert "Transcript cannot be empty" in response.json()["detail"]
