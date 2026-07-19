import pytest
from fastapi.testclient import TestClient
from backend.main import app
from backend.intelligence import correlation
from backend.seed_data import seed_demo_data

client = TestClient(app)

@pytest.fixture(autouse=True)
def run_around_tests():
    # Initialize the store and hydrate with the seed data for graphing
    correlation.clear_store()
    seed_demo_data()
    yield

def test_fraud_network_graph_structure():
    response = client.get("/intelligence/graph")
    assert response.status_code == 200
    
    data = response.json()
    
    # We seeded 18 cases, plus various identifiers.
    assert len(data["nodes"]) > 18
    assert len(data["links"]) > 18
    
    # Seed data should produce at least 3 campaign clusters (CBI Ring, UPI Cashback, Courier Extortion) + isolated noise
    assert data["clusters_count"] >= 3

def test_fraud_network_infrastructure_flagging():
    response = client.get("/intelligence/graph")
    data = response.json()

    flagged = data["infrastructures_flagged"]
    
    # +91-9988776655 is shared among CR cases. We expect it flagged.
    infrastructures = [i["value"] for i in flagged]
    assert "+91-9988776655" in infrastructures
    
    # Ensure they are sorted by connection degree descending
    if len(flagged) >= 2:
        assert flagged[0]["connected_cases_count"] >= flagged[1]["connected_cases_count"]

def test_fraud_network_bipartite_rules():
    response = client.get("/intelligence/graph")
    data = response.json()
    
    cases = set(n["id"] for n in data["nodes"] if n["type"] == "case")
    # All links must connect a case to an identifier (no case-to-case or ident-to-ident directly)
    for link in data["links"]:
        is_source_case = link["source"] in cases
        is_target_case = link["target"] in cases
        # Exactly one end of the link must be a case
        assert is_source_case != is_target_case
