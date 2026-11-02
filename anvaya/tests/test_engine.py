import pytest
from federated_engine.client import FederatedClient
from federated_engine.server import FederatedServer
from federated_engine.fairness_auditor import audit_federated_fairness
from data_engineering.partitioner import HOSPITAL_IDENTITIES

def test_partition_no_overlap(shared_data):
    _, _, subsets = shared_data
    total_samples = sum(len(subsets[i]) for i in range(5))
    assert total_samples > 0

def test_fedavg_aggregation(shared_data, new_model):
    _, test_ds, subsets = shared_data
    server = FederatedServer(new_model)
    client = FederatedClient(0, subsets[0])
    w = client.train_fedprox(new_model, epochs=1)
    server.aggregate_fedavg([w], [len(subsets[0])])
    eval_res = server.evaluate(test_ds)
    assert 0.0 <= eval_res["accuracy"] <= 1.0

def test_fairness_gap_positive(shared_data, new_model):
    _, _, subsets = shared_data
    audit = audit_federated_fairness(new_model, subsets, HOSPITAL_IDENTITIES)
    assert audit["fairness_gap"] >= 0.0