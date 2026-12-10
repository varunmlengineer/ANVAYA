# ANVAYA — Enterprise Privacy-Preserving Federated Learning Platform

ANVAYA is an open-source, end-to-end federated learning (FL) platform built for collaborative machine learning across regulated institutions such as banks and hospitals. It combines distributed PyTorch training, a zero-disk RAM processing pipeline, Byzantine-robust aggregation, and differential privacy auditing under a unified orchestration layer.

---

## Key Capabilities

- **Zero-Disk RAM Pipeline:** Processes raw institutional data strictly in volatile memory during local training rounds to prevent unintended disk persistence and support strict data-residency requirements.
- **Byzantine-Robust Aggregation:** Supports both standard **Federated Averaging (FedAvg)** and robust **Coordinate Median** aggregation to defend against corrupted or poisoned client updates.
- **Differential Privacy Auditing (Epsilon Ledger):** Tracks cumulative privacy budget ($\varepsilon$) expenditure across training rounds for auditability and compliance verification.
- **Banking Federation Module:** Enables cross-institution credit default prediction without centralizing sensitive customer financial records.
- **Healthcare Security Lab:** Provides a controlled testbed for simulating adversarial federated threats, including data poisoning and malicious model updates.
- **Real-Time Monitoring Dashboard:** Tracks active federation rounds, aggregation health, model metrics, and privacy ledger state via a Next.js interface.

---

## High-Level Architecture

```mermaid
flowchart LR
    UI["Next.js / React Dashboard"] -->|REST API| API["FastAPI Orchestrator"]
    API -->|Round Metadata & Epsilon Ledger| DB[("MongoDB")]
    API <-->|Model Weights & Updates| AGG["PyTorch Aggregation Engine\n(FedAvg / Coordinate Median)"]
    AGG <-->|Encrypted Weight Sync| N1["Institution Node 1\n(Zero-Disk RAM Pipeline)"]
    AGG <-->|Encrypted Weight Sync| N2["Institution Node 2\n(Zero-Disk RAM Pipeline)"]
    AGG <-->|Encrypted Weight Sync| N3["Adversarial / Security Lab Node"]