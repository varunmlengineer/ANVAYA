import numpy as np
from federated_engine.server import FederatedServer

def audit_federated_fairness(global_model, client_subsets, hospital_identities):
    server = FederatedServer(global_model)
    client_evals = []

    for cid, dataset in client_subsets.items():
        identity = hospital_identities[cid] if cid < len(hospital_identities) else {"name": f"Hospital-{cid}", "code": f"H-{cid}"}
        perf = server.evaluate(dataset)
        perf["client_id"] = cid
        perf["hospital_name"] = identity["name"]
        perf["hospital_code"] = identity["code"]
        perf["sample_count"] = len(dataset)
        client_evals.append(perf)

    accuracies = [c["accuracy"] for c in client_evals]
    best_client = max(client_evals, key=lambda x: x["accuracy"])
    worst_client = min(client_evals, key=lambda x: x["accuracy"])
    fairness_gap = float(max(accuracies) - min(accuracies))
    variance = float(np.var(accuracies))

    return {
        "client_evaluations": client_evals,
        "best_client": best_client,
        "worst_client": worst_client,
        "fairness_gap": round(fairness_gap, 4),
        "accuracy_variance": round(variance, 6),
        "mean_accuracy": round(float(np.mean(accuracies)), 4)
    }