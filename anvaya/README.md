# ANVAYA (अन्वय): Federated Trust Evaluation Platform

ANVAYA is an evaluation platform for federated learning in multi-institutional healthcare settings. It models 5 autonomous hospitals, runs FedAvg/FedProx, audits non-IID data forensics, provides calibrated DP-SGD accounting, runs empirical Membership Inference Attacks (MIA), and tests coordinate-wise median Byzantine resilience.

## Quickstart

### 1. Backend Setup
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python test_runner_30_cycles.py
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload