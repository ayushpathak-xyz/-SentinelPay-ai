# SentinelPay AI — Enterprise Fraud Intelligence Platform (PS14)

> Enterprise real-time hybrid fraud detection platform solving the **speed-vs-explainability tradeoff** in digital payments by pairing a sub-50ms XGBoost + TreeSHAP scoring engine with an asynchronous Gemini 2.5 Flash Compliance Analyst.

## Architecture

```mermaid
flowchart LR
    A["Incoming Payment (UPI / Card)"] --> B["Layer 1: XGBoost + TreeSHAP (<50ms)"]
    B -->|"Risk < 35%"| C["APPROVED · Low Risk"]
    B -->|"35% ≤ Risk < 65%"| D["2FA REQUIRED · Elevated Risk"]
    B -->|"Risk ≥ 65%"| E["Layer 2: Gemini 2.5 Flash SAR Analyst"]
    E --> F["AI Investigation Desk · Human Review & Verdict"]
```

## Platform Modules

1. **Overview**: Real-time KPI telemetry (`Total Transactions`, `Fraudulent Transactions`, `Flagged Value`, `Latency & ROC-AUC`), Risk Distribution, Fraud Trend Visualization, Risk Category Breakdown, and Recent Suspicious Transactions.
2. **Transactions**: Searchable & filterable transaction ledger (`Transaction ID`, `Amount`, `Timestamp`, `Prediction`, `Risk Score`, `Investigation Status`).
3. **Fraud Detection**: Live scoring workbench connected to `POST /api/analyze` displaying Fraud Probability, Risk Score, Risk Classification, Prediction Explanation, and TreeSHAP Feature Contributions.
4. **Attack Simulator**: Traffic streaming (`1.5s`) and scenario injection (`Normal`, `Impossible Travel`, `Card Testing Burst 4x`, `Account Takeover`) with side-by-side prediction comparison.
5. **AI Investigation**: Evidence-based SAR inspection separating **Automated Model Predictions** from **Human Verified Fraud** verdicts (`Verified Fraud`, `False Positive`, `Under Review`).
6. **Settings**: Live threshold configuration (`Step-Up 2FA` & `High-Risk AI Trigger`), model diagnostics, and session history reset.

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
