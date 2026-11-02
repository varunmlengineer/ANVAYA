import copy
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from federated_engine.server import FederatedServer

def train_centralized_benchmark(model_class, full_train_dataset, test_dataset, epochs=5, lr=0.01):
    model = model_class()
    model.train()
    loader = DataLoader(full_train_dataset, batch_size=32, shuffle=True)
    optimizer = torch.optim.SGD(model.parameters(), lr=lr)
    criterion = nn.CrossEntropyLoss()

    for _ in range(epochs):
        for X, y in loader:
            if len(X) <= 1:
                continue
            optimizer.zero_grad()
            out = model(X)
            loss = criterion(out, y)
            loss.backward()
            optimizer.step()

    server = FederatedServer(model)
    return server.evaluate(test_dataset)

def train_local_only_baselines(model_class, client_subsets, test_dataset, epochs=5, lr=0.01):
    results = {}
    for cid, c_data in client_subsets.items():
        model = model_class()
        model.train()
        loader = DataLoader(c_data, batch_size=32, shuffle=True)
        optimizer = torch.optim.SGD(model.parameters(), lr=lr)
        criterion = nn.CrossEntropyLoss()

        for _ in range(epochs):
            for X, y in loader:
                if len(X) <= 1:
                    continue
                optimizer.zero_grad()
                out = model(X)
                loss = criterion(out, y)
                loss.backward()
                optimizer.step()

        server = FederatedServer(model)
        eval_metrics = server.evaluate(test_dataset)
        eval_metrics["client_id"] = cid
        results[cid] = eval_metrics

    return results