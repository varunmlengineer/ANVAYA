# ANVAYA Federated Learning Platform — Enterprise Project Execution Guideline (Mode B)

> **End-to-End Engineering Specification for Privacy-Preserving Distributed Machine Learning in Regulated Sectors**
>
> **Repository:** `https://github.com/varunmlengineer/ANVAYA`  
> **Stack:** Python, FastAPI, PyTorch, Next.js/React, MongoDB  
> **Status:** Production Hardening Blueprint (Mode B: Full Production / Enterprise)

---

## Phase 0: Discovery, Assumptions & Out-of-Scope Register

Because this guideline is generated from the ANVAYA project brief without a fixed enterprise SLA or budget sheet, all unknown operational parameters are marked `[TBD]` for engineering sign-off.

- **Assumptions:**
  - ANVAYA operates in cross-silo federated topologies (2–50 institutional nodes such as banks or hospitals).
  - Raw training data never leaves node volatile RAM.
  - Model weights and privacy budgets are coordinated over TLS 1.3.
  - MongoDB stores only non-sensitive metadata, round telemetry, and Epsilon ledger entries.
- **Explicitly Out of Scope (v1.0):**
  - Cross-device mobile/IoT edge federation (10,000+ intermittent phones).
  - Fully Homomorphic Encryption (FHE) training loops.
  - Custom bare-metal CUDA kernel authoring.
  - Automated regulatory certification filing.

---

## 1. Project Triage, Trade-Offs & Selected SDLC

- **Product Category & Archetype:** Generic Open-Source Platform (with customizable vertical modules for Banking and Healthcare). Archetype: **Distributed Multi-Node ML Orchestration & Privacy-Auditing System**.
- **Trade-Off Triangle Priority:** *Security & Privacy Correctness* (non-negotiable) > *Functionality* (robust aggregation + DP auditing) > *Timeliness*. Shipping an unverified privacy ledger or leaky RAM pipeline invalidates the core value proposition.
- **Selected SDLC (Hybrid Mode B):** Upfront Plan-Driven Architecture, API Contracts, and Threat Modeling (Sections 3–6), followed by 2-week **Agile / Scrum** implementation sprints with strict CI/CD verification gates and continuous refactoring.

---

## 2. Feasibility Study, Feature Tiers & Risk Register

**Feasibility Verdict:** *GO (Conditional on Hardening).* The core stack (FastAPI + PyTorch + Next.js + MongoDB) is mature and open-source. Transitioning from hackathon prototype to production requires solving async node fault tolerance, verifiable memory zeroing, and Byzantine attack defense.

### Feature Priority Tiers
- **Required (v1.0 Production MVP):** Async FastAPI orchestrator, PyTorch FedAvg & Coordinate Median aggregators, zero-disk RAM data loader with explicit memory scrubbing, immutable Epsilon DP ledger in MongoDB, Banking credit-default module, Healthcare poisoning security lab, Next.js telemetry dashboard, Docker Compose deployment, and automated `pytest` suite.
- **Desirable (v1.1):** Krum and Trimmed Mean Byzantine-robust aggregators, mTLS node authentication, OpenTelemetry/Prometheus metrics export, and Helm charts for Kubernetes.
- **Optional (Stretch):** Secure Aggregation (SecAgg) cryptographic masking, differential privacy accountant plug-ins (Opacus/RDP), and multi-tenant RBAC.

### Enterprise Risk Register

| Risk ID & Type | Risk Description | Prob. / Impact | Mitigation Strategy (Avoid / Minimize / Contingency) |
| :--- | :--- | :--- | :--- |
| **R-01 [Security]** | Raw sensitive data swapped to disk (OS swap/pagefile) violating zero-disk residency. | Med / Catastrophic | Disable swap in container runtime; enforce `mlock`/in-memory buffers; zero-fill tensors post-epoch; audit via memory profiler. |
| **R-02 [ML/Security]** | Byzantine node submits poisoned gradients degrading global model accuracy. | High / High | Default to Coordinate Median / Krum / Trimmed Mean; enforce $L_2$ norm clipping; flag anomalous cosine-similarity updates. |
| **R-03 [Tech]** | Straggler or dropped client nodes stall synchronous aggregation rounds. | High / Med | Implement per-round quorum thresholds (e.g., 80% of nodes) and strict HTTP/gRPC timeouts with graceful round continuation. |
| **R-04 [Privacy]** | Floating-point drift or race conditions corrupt Epsilon DP budget accounting. | Med / High | Use atomic MongoDB transactions for ledger updates; halt node participation automatically once $\varepsilon \ge \varepsilon_{\max}$. |
| **R-05 [Ops]** | Secrets (MongoDB URIs, JWT keys) leaked in public open-source repo. | Med / High | Enforce pre-commit secret scanning (Gitleaks/TruffleHog) and GitHub Actions CI checks; use `.env.example` only. |

---

## 3. Software Requirements Specification (ISO/IEC/IEEE 29148)

### 3.1 Functional Requirements (FR)
- **FR-01 (Federation Orchestration):** The orchestrator *shall* register institutional client nodes, distribute global model weights, collect local updates per round, and trigger aggregation once quorum or timeout is reached.
- **FR-02 (Zero-Disk RAM Pipeline):** Client nodes *shall* ingest, preprocess, train, and discard raw institutional datasets strictly in volatile RAM without writing temporary files, checkpoints, or logs containing raw records to persistent storage.
- **FR-03 (Robust Aggregation):** The aggregation engine *shall* support pluggable strategies including FedAvg and Coordinate Median (v1.0) and *should* support Krum and Trimmed Mean (v1.1).
- **FR-04 (Epsilon DP Ledger):** The system *shall* record cumulative privacy loss ($\varepsilon, \delta$) per federation and per node in an append-only MongoDB ledger and *shall* reject training rounds that exceed the configured privacy budget $\varepsilon_{\max}$.
- **FR-05 (Vertical Modules):** The platform *shall* include a Banking Federation module (credit default prediction) and a Healthcare Security Lab capable of injecting configurable data-poisoning and update-manipulation attacks.
- **FR-06 (Monitoring Dashboard):** The Next.js dashboard *shall* display live round status, global/local accuracy and loss curves, active node health, attack detection alerts, and remaining Epsilon budget.

### 3.2 Structured Specification: Robust Aggregation Step

| Field | Specification |
| :--- | :--- |
| **Function** | `aggregate_round_updates(round_id, updates, strategy, clip_norm)` |
| **Inputs & Source** | List of client weight delta tensors `updates`, `strategy` $\in$ {FedAvg, CoordMedian, Krum, TrimmedMean}, $L_2$ `clip_norm` from FastAPI Orchestrator. |
| **Outputs & Dest.** | Aggregated global weight tensor `W_global_next` + anomaly flags $\rightarrow$ Orchestrator & MongoDB Round Audit Log. |
| **Pre-condition** | `len(updates) >= quorum_min`; all tensors match global model layer shapes; node DP budgets $\le \varepsilon_{\max}$. |
| **Post-condition** | Global model version incremented; Epsilon ledger atomically updated; raw client update tensors purged from RAM. |
| **Side Effects** | Emits structured telemetry event; flags nodes whose update norm exceeds `clip_norm` threshold. |

### 3.3 Quantitative Non-Functional Requirements (NFR)

| Category | Testable Quantitative Target |
| :--- | :--- |
| **Performance** | Orchestrator API p95 control-plane latency $\le 200\text{ ms}$; aggregation of 20 client updates ($\le 10\text{M}$ params) completes in $\le 5\text{ sec}$. |
| **Privacy / Security** | Zero bytes of raw training data written to disk (verified via filesystem/strace audit); 100% of node-orchestrator traffic over TLS 1.3. |
| **Availability** | Orchestrator control plane availability $\ge 99.9\%$ ($\le 43\text{ min}$ unplanned downtime/month); single node crash shall not halt a round. |
| **Reliability** | POFOD $\le 0.001$ for Epsilon ledger writes; atomic rollback on failed MongoDB transactions with zero budget corruption. |
| **Maintainability** | New aggregation algorithms added via a single Python abstract base class (`BaseAggregator`) without modifying orchestrator routes. |
| **Portability** | Full multi-node local simulation spins up via single `docker compose up` command on Linux/macOS/Windows WSL2. |

### 3.4 Requirements Traceability Matrix (RTM — Core Sample)

| Req ID | Design Component | Verification Method | Test Artifact |
| :--- | :--- | :--- | :--- |
| **FR-01** | FastAPI Round Coordinator | Integration & Timeout Test | `tests/test_orchestrator.py` |
| **FR-02** | RAM-Only DataLoader | Filesystem Audit & Unit Test | `tests/test_zero_disk.py` |
| **FR-03** | PyTorch Aggregator Engine | Unit & Poisoning Simulation | `tests/test_aggregators.py` |
| **FR-04** | MongoDB Epsilon Ledger | Concurrency & Budget Gate Test | `tests/test_dp_ledger.py` |

---

## 4. System Models (UML 2 + C4 in Mermaid)

### 4.1 C4 Level 1–2: System Context & Container Diagram

```mermaid
flowchart LR
    Admin[ML Engineer / Auditor] -->|HTTPS| UI[Next.js Monitoring Dashboard]
    UI -->|REST / WebSocket| API[FastAPI Orchestrator]
    API -->|Atomic Writes| DB[(MongoDB: Metadata & Epsilon Ledger)]
    API <-->|TLS 1.3: Global Weights / Deltas| N1[Banking Node: RAM-Only PyTorch]
    API <-->|TLS 1.3: Global Weights / Deltas| N2[Healthcare Node: RAM-Only PyTorch]
    API <-->|Attack Injection| LAB[Healthcare Security Lab Simulator]
```

### 4.2 Sequence Diagram: Single Federated Learning Round

```mermaid
sequenceDiagram
    participant O as FastAPI Orchestrator
    participant L as MongoDB Epsilon Ledger
    participant N as Client Node (RAM-Only)
    participant A as PyTorch Aggregator
    O->>L: Check cumulative epsilon < max_budget
    L-->>O: Budget Approved
    O->>N: Dispatch Global Weights (Round r)
    N->>N: Load data in RAM, train local epochs, clip & add DP noise
    N->>N: Zero-fill & purge raw data from RAM
    N-->>O: Submit Weight Delta + Local Metrics
    O->>A: Run Robust Aggregation (CoordMedian / Krum)
    A-->>O: Return Global Weights (Round r+1) + Anomaly Flags
    O->>L: Atomically commit round audit & increment epsilon
```

### 4.3 State Machine: Orchestrator Round Lifecycle

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> BUDGET_CHECK : start_round()
    BUDGET_CHECK --> HALTED : epsilon >= max_budget
    BUDGET_CHECK --> DISPATCHING : budget_ok
    DISPATCHING --> COLLECTING : weights_sent
    COLLECTING --> AGGREGATING : quorum_met OR timeout
    COLLECTING --> FAILED : updates < min_quorum
    AGGREGATING --> COMMITTED : weights_updated & ledger_saved
    COMMITTED --> IDLE : next_round_ready
```

---

## 5. Software Architecture, ADRs & API Contracts

**Architectural Style:** **Multi-Tier Client-Server + Hub-and-Spoke Distributed Federation**. The FastAPI Orchestrator serves as the stateless control plane; PyTorch workers execute compute-heavy local training in isolated containers; MongoDB persists audit state; Next.js renders real-time telemetry.

### 5.1 Architecture Decision Records (ADRs)

| ADR ID | Decision | Alternatives Considered | Consequences & Trade-Offs |
| :--- | :--- | :--- | :--- |
| **ADR-01** | FastAPI async orchestrator over REST/JSON + binary tensor payloads. | gRPC (Flower/PySyft style), Flask. | Fast prototyping, native OpenAPI docs, async I/O; slightly higher serialization overhead than gRPC for very large models. |
| **ADR-02** | Zero-disk RAM pipeline for client data ingestion. | Encrypted local disk cache. | Eliminates data-at-rest leakage; limits dataset size per node to available container RAM. |
| **ADR-03** | MongoDB for Epsilon ledger & round metadata. | PostgreSQL, SQLite. | Flexible schema for heterogeneous ML metrics; requires multi-document ACID transactions for strict ledger integrity. |

### 5.2 Core Control-Plane API Contracts
- `POST /api/v1/federations/{id}/rounds/start` — Validates DP budget, initializes round, returns `round_id` and model weight checksum.
- `GET /api/v1/federations/{id}/weights/latest` — Streams serialized PyTorch `state_dict` over TLS.
- `POST /api/v1/federations/{id}/rounds/{r}/updates` — Accepts signed client weight delta, sample count, and local validation metrics.
- `GET /api/v1/federations/{id}/ledger` — Returns immutable Epsilon DP accounting history and remaining budget.

---

## 6. Dependability, Security Threat Model & Ethics

### STRIDE + Adversarial FL Threat Model

| Threat Vector | Attack Scenario | Engineering Control |
| :--- | :--- | :--- |
| **Data Poisoning / Model Tampering** | Malicious node flips labels or scales gradients to inject a backdoor. | Byzantine-robust aggregation (Coordinate Median, Krum, Trimmed Mean) + $L_2$ gradient norm clipping + anomaly logging. |
| **Gradient Inversion / Info Disclosure** | Honest-but-curious server reconstructs raw patient/bank records from gradients. | Gaussian/Laplace Differential Privacy noise injection on client before upload; strict Epsilon budget cap. |
| **Spoofing & Unauthorized Node** | Rogue client joins federation to exfiltrate global model weights. | JWT/mTLS client certificate authentication; allowlisted node registry; signed update payloads. |
| **Denial of Service (Stragglers)** | Compromised node delays or floods update endpoints. | Per-round deadlines, quorum-based aggregation, rate limiting, and max payload size enforcement. |

**Ethics & Licensing:** Commit an OSI-approved license (Apache-2.0 or MIT) to the repository root. Enforce data residency compliance (GDPR/HIPAA/RBI alignment) via the zero-disk RAM invariant, and document fairness/bias limitations in the Banking credit-default model card.

---

## 7. Repository Structure & Atomic Implementation Roadmap

```text
ANVAYA/
├── orchestrator/          # FastAPI app, round coordinator, auth, DP ledger service
├── fl_engine/             # PyTorch models, BaseAggregator (FedAvg, CoordMedian, Krum, TrimmedMean)
├── client_node/           # Zero-disk RAM data loader, local trainer, DP noise injector
├── security_lab/          # Healthcare poisoning & update-manipulation attack simulators
├── dashboard/             # Next.js / React telemetry & Epsilon ledger UI
├── tests/                 # pytest unit, integration, zero-disk audit & adversarial suites
├── docker/                # Dockerfiles + docker-compose.yml (multi-node simulation)
├── .github/workflows/     # CI: ruff/flake8, mypy, pytest, Gitleaks secret scan, Docker build
└── .env.example           # Sanitized environment template (never commit .env)
```

**Git & Release Workflow:** Protected `main` branch; feature branches (`feat/krum-aggregator`); PRs require passing CI + 1 code review; semantic versioning starting with `v0.1.0`.

---

## 8. Verification, Validation & Testing (V-Model + ML Suite)

- **Unit Testing (White-Box + Black-Box):** Test every aggregator (FedAvg, Coordinate Median, Krum, Trimmed Mean) against identical tensors, extreme outliers, NaN/Inf gradients, and single-client boundary cases using `pytest`.
- **Zero-Disk Verification:** Run client training inside a read-only container filesystem (`read_only: true` in Docker) with `/tmp` mounted as `tmpfs`; any unexpected disk write fails the test immediately.
- **Adversarial & ML Evaluation Suite:** Benchmark global model accuracy and F1-score on the Banking credit-default dataset and Healthcare lab under 0%, 10%, 20%, and 30% poisoned nodes; verify Coordinate Median/Krum maintains accuracy within `[TBD]%` of clean baseline.
- **Integration & Concurrency Testing:** Simulate 5+ concurrent nodes submitting updates simultaneously to verify MongoDB Epsilon ledger atomicity and straggler timeout handling.
- **AI-Assisted Test Generation:** Use the Playbook's Syntax & Semantic test prompts on every new FastAPI route and PyTorch aggregator, followed by mandatory human review to eliminate hallucinated assertions.

---

## 9. Deployment, DevSecOps & Evolution Plan

- **CI/CD Pipeline (GitHub Actions):** On every push/PR, execute: (1) Gitleaks secret scan, (2) Ruff linting & Mypy static type checks, (3) `pytest` unit & adversarial suites, and (4) Docker image build verification.
- **Containerized Deployment:** Ship a single-command `docker-compose.yml` spinning up MongoDB, FastAPI Orchestrator, Next.js Dashboard, and 3 isolated client nodes (with swap disabled) for reproducible local and staging evaluation.
- **Observability Stack:** Structured JSON logging (correlation IDs per `round_id`), Sentry for exception tracking, and OpenTelemetry/Prometheus metrics (round duration, dropped nodes, gradient norm distribution, remaining $\varepsilon$) visualized in Grafana.
- **Maintenance & Evolution:** Track PyTorch/FastAPI security advisories via Dependabot; maintain backward-compatible API versioning (`/api/v1/`); schedule quarterly refactoring sprints to prevent architectural decay as new aggregators and vertical modules are added.