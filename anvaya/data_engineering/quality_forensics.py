import numpy as np
import torch
from scipy.stats import entropy

def analyze_client_data_quality(client_id, dataset, identity=None):
    X = dataset.X.numpy() if isinstance(dataset.X, torch.Tensor) else np.asarray(dataset.X)
    y = dataset.y.numpy() if isinstance(dataset.y, torch.Tensor) else np.asarray(dataset.y)
    sample_count = len(y)

    class_0 = int(np.sum(y == 0))
    class_1 = int(np.sum(y == 1))
    imbalance_ratio = float(class_1 / max(1, class_0))
    
    probs = [class_0 / sample_count, class_1 / sample_count] if sample_count > 0 else [0.5, 0.5]
    class_entropy = float(entropy(probs, base=2))

    feature_means = np.mean(X, axis=0).tolist()
    feature_stds = np.std(X, axis=0).tolist()
    nan_count = int(np.isnan(X).sum())

    health_status = "HEALTHY"
    warnings = []
    if class_entropy < 0.65:
        health_status = "SEVERE_SKEW"
        warnings.append(f"Low distribution entropy ({class_entropy:.2f}): Heavy institutional bias")
    if sample_count < 150:
        health_status = "LOW_SAMPLE_VOLUME"
        warnings.append(f"Small cohort size ({sample_count} patients): Risk of local overfitting")

    return {
        "client_id": client_id,
        "hospital_name": identity["name"] if identity else f"Hospital-{client_id}",
        "hospital_code": identity["code"] if identity else f"HOSP-{client_id}",
        "region": identity["region"] if identity else "National",
        "sample_count": sample_count,
        "class_0_count": class_0,
        "class_1_count": class_1,
        "imbalance_ratio": round(imbalance_ratio, 4),
        "class_entropy": round(class_entropy, 4),
        "nan_count": nan_count,
        "feature_mean_avg": round(float(np.mean(feature_means)), 4),
        "feature_std_avg": round(float(np.mean(feature_stds)), 4),
        "health_status": health_status,
        "warnings": warnings
    }