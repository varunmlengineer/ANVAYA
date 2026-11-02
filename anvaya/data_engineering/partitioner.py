import numpy as np
import torch
from data_engineering.dataset_loader import ClinicalDataset

HOSPITAL_IDENTITIES = [
    {"id": 0, "name": "AIIMS New Delhi", "code": "AIIMS-DEL", "region": "North", "beds": 2400},
    {"id": 1, "name": "PGIMER Chandigarh", "code": "PGIMER-CHD", "region": "North", "beds": 1900},
    {"id": 2, "name": "CMC Vellore", "code": "CMC-VEL", "region": "South", "beds": 1700},
    {"id": 3, "name": "Tata Memorial Mumbai", "code": "TMC-MUM", "region": "West", "beds": 1500},
    {"id": 4, "name": "Apollo Hospitals Chennai", "code": "APOLLO-CHE", "region": "South", "beds": 1200}
]

def partition_dirichlet(dataset, num_clients=5, alpha=0.5, seed=42):
    np.random.seed(seed)
    targets = dataset.y.numpy()
    num_classes = len(np.unique(targets))
    client_indices = {i: [] for i in range(num_clients)}

    for k in range(num_classes):
        idx_k = np.where(targets == k)[0]
        np.random.shuffle(idx_k)

        proportions = np.random.dirichlet(np.repeat(alpha, num_clients))
        proportions = np.cumsum(proportions)
        split_points = (proportions[:-1] * len(idx_k)).astype(int)
        splits = np.split(idx_k, split_points)

        for client_id in range(num_clients):
            client_indices[client_id].extend(splits[client_id])

    client_subsets = {}
    for client_id in range(num_clients):
        np.random.shuffle(client_indices[client_id])
        sub_X = dataset.X[client_indices[client_id]].numpy()
        sub_y = dataset.y[client_indices[client_id]].numpy()
        client_subsets[client_id] = ClinicalDataset(sub_X, sub_y)

    return client_subsets