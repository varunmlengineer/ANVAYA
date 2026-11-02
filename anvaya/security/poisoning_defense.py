import copy
from federated_engine.server import FederatedServer
from federated_engine.client import FederatedClient

def execute_poisoning_experiment(global_model_init, client_subsets, client_samples,
                                  poisoned_client_id=2, poison_ratio=0.8,
                                  aggregation_strategy="fedavg"):
    model_under_test = copy.deepcopy(global_model_init)
    server = FederatedServer(model_under_test)

    clients = []
    for cid, dataset in client_subsets.items():
        is_mal = (cid == poisoned_client_id)
        ratio = poison_ratio if is_mal else 0.0
        clients.append(FederatedClient(cid, dataset, is_malicious=is_mal, poison_ratio=ratio))

    client_weights = []
    for c in clients:
        w_k = c.train_fedprox(model_under_test, epochs=2, lr=0.01)
        client_weights.append(w_k)

    if aggregation_strategy.lower() == "median":
        server.aggregate_coordinate_median(client_weights)
    else:
        server.aggregate_fedavg(client_weights, client_samples)

    return server.global_model