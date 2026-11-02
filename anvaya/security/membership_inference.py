import numpy as np
import torch
from sklearn.metrics import roc_auc_score, accuracy_score

class MembershipInferenceAuditor:
    def __init__(self, model):
        self.model = model
        self.model.eval()

    def audit(self, member_dataset, non_member_dataset):
        criterion = torch.nn.CrossEntropyLoss(reduction="none")

        def get_losses(dataset):
            X = dataset.X
            y = dataset.y
            with torch.no_grad():
                out = self.model(X)
                losses = criterion(out, y).cpu().numpy()
            return losses

        member_losses = get_losses(member_dataset)
        non_member_losses = get_losses(non_member_dataset)

        y_true = np.concatenate([np.ones_like(member_losses), np.zeros_like(non_member_losses)])
        y_scores = np.concatenate([-member_losses, -non_member_losses])

        auc = roc_auc_score(y_true, y_scores)
        median_thresh = np.median(y_scores)
        y_pred = (y_scores >= median_thresh).astype(int)
        acc = accuracy_score(y_true, y_pred)
        advantage = 2.0 * (auc - 0.5)

        return {
            "mia_auc": round(float(auc), 4),
            "mia_accuracy": round(float(acc), 4),
            "attack_advantage": round(float(max(0.0, advantage)), 4),
            "member_mean_loss": round(float(np.mean(member_losses)), 4),
            "non_member_mean_loss": round(float(np.mean(non_member_losses)), 4)
        }