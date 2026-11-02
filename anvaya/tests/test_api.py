import pytest
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)

def test_api_health():
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ONLINE"

def test_api_forensics():
    resp = client.get("/api/v1/forensics?alpha=0.5")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["clients"]) == 5

def test_api_training_execution():
    payload = {
        "alpha": 0.5,
        "rounds": 1,
        "aggregation": "fedavg",
        "dp_enabled": True,
        "noise_scale": 0.1,
        "clip_norm": 1.0,
        "poisoning_enabled": False
    }
    resp = client.post("/api/v1/train", json=payload)
    assert resp.status_code == 200
    res = resp.json()
    assert "experiment_id" in res
    assert "fairness_audit" in res