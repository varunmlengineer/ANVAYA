import pytest
from data_engineering.dataset_loader import load_or_generate_clinical_dataset
from data_engineering.partitioner import partition_dirichlet
from federated_engine.models import ClinicalMLP

@pytest.fixture(scope="session")
def shared_data():
    train_ds, test_ds, _ = load_or_generate_clinical_dataset(n_samples=600, random_seed=42)
    subsets = partition_dirichlet(train_ds, num_clients=5, alpha=0.5, seed=42)
    return train_ds, test_ds, subsets

@pytest.fixture
def new_model():
    return ClinicalMLP(input_dim=13, hidden_dim=16, num_classes=2)