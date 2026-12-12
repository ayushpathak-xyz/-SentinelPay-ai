# SentinelPay AI — Real-Time Hybrid Fraud Detection SOC (PS14)

> Solving the **speed-vs-explainability tradeoff** in modern Indian digital payments (UPI, Cards, NetBanking) by pairing sub-50ms tabular ML + TreeSHAP attribution with an asynchronous Gemini 2.5 Flash Compliance Analyst.

## Why SentinelPay AI?

Traditional rule engines flood analysts with false positives, while pure LLM pipelines are too slow for millisecond payment authorization. **SentinelPay AI** separates the hot path from deep compliance reasoning:

```mermaid
flowchart LR
    A["Incoming Payment (UPI / Card)"] --> B["Layer 1: XGBoost + TreeSHAP (<50ms)"]
    B -->|"Risk < 35%"| C["APPROVED · Immediate Settlement"]
    B -->|"35% ≤ Risk < 65%"| D["2FA REQUIRED · Step-Up Challenge"]
    B -->|"Risk ≥ 65%"| E["Layer 2: Gemini 2.5 Flash SAR Analyst"]
    E --> F["2-Sentence Plain-English SAR + Action"]
```

## Key Capabilities

- **Layer 1 — Sub-50ms ML Scoring Engine (`/backend`)**:
  - Trained `XGBClassifier` on 12,000 synthetic payment events covering normal traffic, impossible geo-travel, rapid micro-transaction card testing, and international account takeovers (`ROC-AUC: 96.03%`).
  - Real-time `shap.TreeExplainer` extraction surfaces the top 3 risk drivers for every single transaction.
- **Layer 2 — Explainable AI Compliance Copilot (`/backend/ai_analyst.py`)**:
  - Triggers asynchronously via `google-genai` (`gemini-2.5-flash`) **only** when `risk_score >= 0.65`, generating a concise 2-sentence Suspicious Activity Report (SAR) and action recommendation (`APPROVE`, `CHALLENGE_2FA`, `FREEZE_ACCOUNT`), with a deterministic rule-based fallback if `GEMINI_API_KEY` is omitted.
- **Interactive FinTech SOC Dashboard (`/frontend`)**:
  - **Live KPI Telemetry**: Total Scanned, Fraud Blocked (`₹`), Avg ML Latency (`ms`), Model ROC-AUC.
  - **Attack Simulator & Custom Sandbox**: Auto-Stream Traffic (`1 tx / 1.5s`), 4 instant attack buttons, and an interactive `Custom Tx` modal calling `POST /api/analyze`.
  - **Human-in-the-Loop Inspector**: Filterable transaction feed with customer personas, horizontal SHAP attribution chart, Gemini SAR summary card, analyst override controls (`Confirm Freeze` / `Send 2FA` / `Mark Safe`), and a live 25-transaction risk trend chart.

## Quick Start

### 1. Backend (FastAPI + XGBoost + SHAP + Gemini)
```bash
cd backend
cp .env.example .env        # Optional: set GEMINI_API_KEY
python3 -m virtualenv .venv
source .venv/bin/activate
pip install -r requirements.txt
python train_model.py       # Auto-runs on startup if fraud_model.joblib is absent
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend (React + TypeScript + Tailwind + Recharts)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.
