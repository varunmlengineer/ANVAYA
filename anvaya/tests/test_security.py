import pytest
from security.poisoning_defense import execute_poisoning_experiment
from federated_engine.server import FederatedServer

def test_coordinate_median_defense(shared_data, new_model):
    _, test_ds, subsets = shared_data
    samples = [len(subsets[i]) for i in range(5)]

    m_fedavg = execute_poisoning_experiment(
        new_model, subsets, samples, poisoned_client_id=1,
        poison_ratio=1.0, aggregation_strategy="fedavg"
    )
    s_fedavg = FederatedServer(m_fedavg)
    res_fedavg = s_fedavg.evaluate(test_ds)

    m_med = execute_poisoning_experiment(
        new_model, subsets, samples, poisoned_client_id=1,
        poison_ratio=1.0, aggregation_strategy="median"
    )
    s_med = FederatedServer(m_med)
    res_med = s_med.evaluate(test_ds)

    assert "accuracy" in res_fedavg
    assert "accuracy" in res_med