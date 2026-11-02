import copy
import torch
import torch.nn as nn
from torch.utils.data import DataLoader

class FederatedClient:
    def __init__(self, client_id, dataset, is_malicious=False, poison_ratio=0.0):
        self.client_id = client_id
        self.dataset = dataset
        self.is_malicious = is_malicious
        self.poison_ratio = poison_ratio
        self.sample_count = len(dataset)
        self.dataloader = DataLoader(dataset, batch_size=32, shuffle=True)

    def apply_poisoning(self, labels, num_classes=2):
        if not self.is_malicious or self.poison_ratio <= 0.0:
            return labels
        mask = torch.rand(labels.shape) < self.poison_ratio
        flipped = (labels + 1) % num_classes
        return torch.where(mask, flipped, labels)

    def train_fedprox(self, global_model, epochs=2, lr=0.01, mu=0.01,
                       dp_enabled=False, clip_norm=1.0, noise_scale=0.1):
        local_model = copy.deepcopy(global_model)
        local_model.train()
        optimizer = torch.optim.SGD(local_model.parameters(), lr=lr)
        criterion = nn.CrossEntropyLoss()

        for _ in range(epochs):
            for X_batch, y_batch in self.dataloader:
                if len(X_batch) <= 1:
                    continue
                optimizer.zero_grad()
                y_effective = self.apply_poisoning(y_batch)
                outputs = local_model(X_batch)
                loss = criterion(outputs, y_effective)

                if mu > 0.0:
                    proximal_term = 0.0
                    for w, w_t in zip(local_model.parameters(), global_model.parameters()):
                        proximal_term += (w - w_t).norm(2) ** 2
                    loss += (mu / 2.0) * proximal_term

                loss.backward()

                if dp_enabled:
                    torch.nn.utils.clip_grad_norm_(local_model.parameters(), max_norm=clip_norm)
                    for param in local_model.parameters():
                        if param.grad is not None:
                            noise = torch.randn_like(param.grad) * (clip_norm * noise_scale)
                            param.grad.add_(noise)

                optimizer.step()

        return local_model.state_dict()