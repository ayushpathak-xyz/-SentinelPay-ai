# SentinelPay AI — Real-Time Hybrid Fraud Transaction Detection System (PS14)

A production-grade two-layer hybrid fraud detection MVP solving the speed-vs-explainability tradeoff in digital payment systems.

## Architecture

- **Layer 1 — Sub-50ms ML Scoring Engine (`/backend`)**:
  - Trained `XGBClassifier` on 12,000 synthetic UPI/card transactions across normal traffic, impossible travel, card-testing bursts, and account takeover patterns.
  - Real-time `shap.TreeExplainer` feature attribution extracting the top 3 SHAP risk contributors per transaction.
- **Layer 2 — Explainable AI Analyst (`/backend/ai_analyst.py`)**:
  - Asynchronous Google Gemini API (`gemini-2.5-flash` via `google-genai`) triggered **only** when `risk_score >= 0.65`.
  - Translates raw transaction telemetry and SHAP attribution into a 2-sentence plain-English Suspicious Activity Report (SAR) and compliance action (`APPROVE`, `CHALLENGE_2FA`, `FREEZE_ACCOUNT`).
  - Includes a deterministic rule-based SAR fallback if `GEMINI_API_KEY` is omitted.
- **SOC Dashboard (`/frontend`)**:
  - React, TypeScript, Tailwind CSS, Lucide Icons, and Recharts dark-mode Security Operations Center UI with live KPI telemetry, Auto-Stream traffic toggle, 4 instant attack triggers, SHAP attribution bars, Gemini SAR drawer, and 25-transaction risk trend chart.

## Quick Start

### 1. Backend
```bash
cd backend
cp .env.example .env   # Optional: add your GEMINI_API_KEY
python3 -m virtualenv .venv
source .venv/bin/activate
pip install -r requirements.txt
python train_model.py  # Also auto-runs on API startup if fraud_model.joblib is absent
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.
