import pytest
from security.differential_privacy import RenyiPrivacyAccountant
from security.membership_inference import MembershipInferenceAuditor
from federated_engine.client import FederatedClient

def test_dp_epsilon_growth():
    accountant = RenyiPrivacyAccountant(sample_rate=0.05, noise_multiplier=0.5)
    accountant.step(1)
    eps1 = accountant.compute_epsilon()
    accountant.step(5)
    eps2 = accountant.compute_epsilon()
    assert eps2 > eps1 > 0.0

def test_membership_inference_audit(shared_data, new_model):
    _, test_ds, subsets = shared_data
    mia = MembershipInferenceAuditor(new_model)
    res = mia.audit(subsets[0], test_ds)
    assert 0.0 <= res["mia_auc"] <= 1.0
    assert 0.0 <= res["attack_advantage"] <= 1.0

def test_dp_noise_addition(shared_data, new_model):
    _, _, subsets = shared_data
    client = FederatedClient(0, subsets[0])
    w_clean = client.train_fedprox(new_model, epochs=1, dp_enabled=False)
    w_noisy = client.train_fedprox(new_model, epochs=1, dp_enabled=True, clip_norm=0.5, noise_scale=0.5)
    assert not all(
        (w_clean[k] == w_noisy[k]).all() for k in w_clean.keys() if "weight" in k
    )