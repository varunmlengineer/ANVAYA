import numpy as np

class RenyiPrivacyAccountant:
    def __init__(self, sample_rate, noise_multiplier, target_delta=1e-5):
        self.q = sample_rate
        self.sigma = noise_multiplier
        self.target_delta = target_delta
        self.total_steps = 0

    def step(self, num_steps=1):
        self.total_steps += num_steps

    def compute_epsilon(self, orders=None):
        if orders is None:
            orders = np.linspace(1.5, 30.0, 50)
        if self.sigma <= 0 or self.total_steps == 0:
            return 0.0

        rdp = []
        for alpha in orders:
            eps_rdp = (alpha * (self.q ** 2) * self.total_steps) / (2 * (self.sigma ** 2))
            rdp.append(eps_rdp)

        epsilons = [
            rdp_val + np.log(1.0 / self.target_delta) / (alpha - 1.0)
            for alpha, rdp_val in zip(orders, rdp)
        ]
        return float(np.min(epsilons))