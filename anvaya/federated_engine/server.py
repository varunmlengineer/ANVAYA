import copy
import io
import torch
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support

def measure_state_dict_bytes(state_dict):
    """Measures the exact serialized PyTorch buffer size in bytes."""
    buffer = io.BytesIO()
    torch.save(state_dict, buffer)
    return buffer.tell()

def validate_client_update(client_state_dict, reference_state_dict):
    """
    Validates tensor shapes, keys, and numerical stability (no NaN/Inf).
    Returns (is_valid: bool, rejection_reason: str).
    """
    if not isinstance(client_state_dict, dict):
        return False, "Payload must be a dictionary of state tensors"
    
    for key, ref_tensor in reference_state_dict.items():
        if key not in client_state_dict:
            return False, f"Missing parameter tensor: {key}"
        
        client_tensor = client_state_dict[key]
        if client_tensor.shape != ref_tensor.shape:
            return False, f"Shape mismatch in {key}: expected {ref_tensor.shape}, got {client_tensor.shape}"
            
        if not torch.isfinite(client_tensor).all():
            return False, f"Numerical instability: NaN or Inf detected in {key}"
            
    return True, "Update verified"

class FederatedServer:
    def __init__(self, global_model):
        self.global_model = global_model

    def aggregate_fedavg(self, client_weights_list, client_samples_list):
        """
        Dynamically normalizes by the sum of ACTUALLY PARTICIPATING clients:
        w_global = sum_{k in S_t} (n_k / sum_{j in S_t} n_j) * w_k
        """
        if not client_weights_list:
            return self.global_model

        active_total_samples = sum(client_samples_list)
        aggregated_dict = copy.deepcopy(client_weights_list[0])

        for key in aggregated_dict.keys():
            aggregated_dict[key] = sum(
                (client_samples_list[i] / active_total_samples) * client_weights_list[i][key].float()
                for i in range(len(client_weights_list))
            )
        self.global_model.load_state_dict(aggregated_dict)
        return self.global_model

    def aggregate_coordinate_median(self, client_weights_list):
        if not client_weights_list:
            return self.global_model

        aggregated_dict = copy.deepcopy(client_weights_list[0])
        for key in aggregated_dict.keys():
            stacked = torch.stack([w[key].float() for w in client_weights_list], dim=0)
            median_val, _ = torch.median(stacked, dim=0)
            aggregated_dict[key] = median_val

        self.global_model.load_state_dict(aggregated_dict)
        return self.global_model

    def evaluate(self, test_dataset):
        self.global_model.eval()
        
        # Define X_tensor here so the model can use it below
        X_tensor = test_dataset.X if isinstance(test_dataset.X, torch.Tensor) else torch.tensor(test_dataset.X, dtype=torch.float32)
        y_true = test_dataset.y.numpy() if isinstance(test_dataset.y, torch.Tensor) else np.asarray(test_dataset.y)

        with torch.no_grad():
            # Pass X_tensor directly into the global model
            outputs = self.global_model(X_tensor)
            preds = torch.argmax(outputs, dim=1).numpy()

        acc = accuracy_score(y_true, preds)
        prec, rec, f1, _ = precision_recall_fscore_support(y_true, preds, average="binary", zero_division=0)

        return {
            "accuracy": round(float(acc), 4),
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "f1": round(float(f1), 4)
        }