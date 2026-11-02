import requests

BASE_URL = "http://127.0.0.1:8000"

def test_full_federated_workflow():
    # 1. Check health
    health = requests.get(f"{BASE_URL}/api/v1/health").json()
    assert health["status"] == "ONLINE"

    # 2. Verify Local Data Readiness for Institutions 0, 1, and 2
    for inst_id in [0, 1, 2]:
        readiness = requests.get(f"{BASE_URL}/api/v1/institutions/{inst_id}/data-readiness?alpha=0.5").json()
        assert readiness["schema_aligned"] is True
        assert readiness["records_count"] > 0

    # 3. Trigger Federated Training with Baselines & Byte Tracking
    payload = {
        "alpha": 0.5,
        "rounds": 3,
        "aggregation": "fedavg",
        "dp_enabled": True,
        "noise_scale": 0.8,
        "participation_rate": 0.8,
        "dropout_rate": 0.2,
        "target_accuracy": 0.70,
        "run_baselines": True
    }
    res = requests.post(f"{BASE_URL}/api/v1/train", json=payload).json()
    
    # 4. Assert Core Deliverables
    assert "three_way_benchmark" in res
    assert "centralized" in res["three_way_benchmark"]
    assert "local_only" in res["three_way_benchmark"]
    assert res["communication_analytics"]["total_bytes_transferred"] > 0
    assert "trust_evaluation" in res
    print("Integration verification successful: Two-sided workflow validated.")

if __name__ == "__main__":
    test_full_federated_workflow()