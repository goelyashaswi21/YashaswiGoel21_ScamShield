import io
import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.intelligence import correlation

client = TestClient(app)

@pytest.fixture(autouse=True)
def run_around_tests():
    # Clear the in-memory stores before each test to guarantee isolations
    correlation.clear_store()
    yield

def test_currency_analyze_genuine_fallback():
    # Since we don't assume external API availability in test runs, we test filename fallbacks.
    # Filename containing "real", "genuine", or "valid" triggers the genuine mock route.
    dummy_file = io.BytesIO(b"dummy image content")
    response = client.post(
        "/analyze-currency",
        files={"file": ("rs500_real_note.jpg", dummy_file, "image/jpeg")}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["authenticity_verdict"] == "likely_genuine"
    assert data["confidence"] == 0.98
    assert data["risk_score"] == 5
    assert data["serial_number"] == "8AB 123456"
    assert any("Verified:" in f for f in data["flagged_features"])

    # Verify that a Case was created in the fusion layer
    cases_resp = client.get("/intelligence/cases")
    assert cases_resp.status_code == 200
    cases_data = cases_resp.json()
    # Should have 1 case (as seed data is loaded on lifespan, but let's just make sure there is at least one containing counterfeit source)
    counterfeit_cases = [c for c in cases_data["cases"] if c["source_module"] == "counterfeit_currency_cv"]
    assert len(counterfeit_cases) == 1
    assert counterfeit_cases[0]["risk_level"] == "low"
    assert counterfeit_cases[0]["threat_type"] == "counterfeit_currency"


def test_currency_analyze_fake_fallback():
    # Filename containing "fake" or "counterfeit" triggers the counterfeit mock route.
    dummy_file = io.BytesIO(b"dummy image content")
    response = client.post(
        "/analyze-currency",
        files={"file": ("rs500_counterfeit_spurious.png", dummy_file, "image/png")}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["authenticity_verdict"] == "likely_counterfeit"
    assert data["confidence"] == 0.92
    assert data["risk_score"] == 95
    assert data["serial_number"] == "5AC 887766"
    assert any("Warning: Security thread does not shift color" in f for f in data["flagged_features"])

    # Verify that a Case was created in the fusion layer with custom properties
    cases_resp = client.get("/intelligence/cases")
    cases_data = cases_resp.json()
    counterfeit_cases = [c for c in cases_data["cases"] if c["source_module"] == "counterfeit_currency_cv"]
    assert len(counterfeit_cases) == 1
    assert counterfeit_cases[0]["risk_level"] == "critical"
    assert counterfeit_cases[0]["risk_score"] == 95


def test_currency_analyze_inconclusive_fallback():
    dummy_file = io.BytesIO(b"dummy image content")
    response = client.post(
        "/analyze-currency",
        files={"file": ("blurry_note_crop.jpg", dummy_file, "image/jpeg")}
    )

    assert response.status_code == 200
    data = response.json()
    assert data["authenticity_verdict"] == "inconclusive_needs_manual_review"
    assert data["confidence"] == 0.65
    assert data["risk_score"] == 45
    assert data["serial_number"] is None

    # Check case is in Fusion Layer
    cases_resp = client.get("/intelligence/cases")
    cases_data = cases_resp.json()
    counterfeit_cases = [c for c in cases_data["cases"] if c["source_module"] == "counterfeit_currency_cv"]
    assert len(counterfeit_cases) == 1
    assert counterfeit_cases[0]["risk_level"] == "medium"


def test_currency_campaign_correlation():
    # Uploading "fake_a.jpg" and "fake_b.jpg" should trigger campaign correlation via their shared serial number "7BB 440055".
    f1 = io.BytesIO(b"dummy content a")
    f2 = io.BytesIO(b"dummy content b")

    # Ingest fake_a
    res1 = client.post(
        "/analyze-currency",
        files={"file": ("fake_a.jpg", f1, "image/jpeg")}
    )
    assert res1.status_code == 200
    case_a_id = res1.json()["case_id"]

    # Ingest fake_b
    res2 = client.post(
        "/analyze-currency",
        files={"file": ("fake_b.jpg", f2, "image/jpeg")}
    )
    assert res2.status_code == 200
    case_b_id = res2.json()["case_id"]

    # Check campaigns
    camp_resp = client.get("/intelligence/campaigns")
    assert camp_resp.status_code == 200
    camp_data = camp_resp.json()

    # Should find our new Counterfeit Currency campaign
    currency_camps = [c for c in camp_data["campaigns"] if "Counterfeit Currency" in c["title"]]
    assert len(currency_camps) == 1
    camp = currency_camps[0]
    
    assert camp["total_cases"] == 2
    assert case_a_id in camp["case_ids"]
    assert case_b_id in camp["case_ids"]
    
    # The shared identifier must be the serial number
    serials = [i for i in camp["shared_identifiers"] if i["type"] == "serial_number"]
    assert len(serials) == 1
    assert serials[0]["value"] == "7bb 440055"

