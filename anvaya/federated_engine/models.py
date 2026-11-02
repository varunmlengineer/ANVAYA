import torch
import torch.nn as nn

class ClinicalMLP(nn.Module):
    def __init__(self, input_dim=13, hidden_dim=32, num_classes=2):
        super(ClinicalMLP, self).__init__()
        self.net = nn.Sequential(
            nn.Linear(input_dim, hidden_dim),
            nn.BatchNorm1d(hidden_dim),
            nn.ReLU(),
            nn.Linear(hidden_dim, 16),
            nn.ReLU(),
            nn.Linear(16, num_classes)
        )

    def forward(self, x):
        return self.net(x)