# SentinelPay

**Catch payment fraud before the money moves, and help the person on the other end understand it.**

Live demo: _add your URL_ · Demo video: _add your link_ · [3-minute demo script](docs/DEMO_SCRIPT.md)

![SentinelPay console](docs/screenshots/console.png)
_Add screenshots to `docs/screenshots/` (console.png, scam-check.png)._

## The problem

UPI is how India pays, and fraud is growing with it. Government data reported to Parliament puts UPI fraud at about **13.4 lakh cases worth ₹1,087 crore in FY24**, up from about 7.25 lakh cases worth ₹573 crore in FY23 ([Inc42](https://inc42.com/buzz/india-saw-upi-frauds-worth-inr-485-cr-in-h1-fy25)). In the first half of FY25 there were another **6.32 lakh cases worth ₹485 crore** ([Business Standard](https://www.business-standard.com/economy/news/indians-see-wallets-drained-by-rs-485-cr-in-upi-scams-124112601339_1.html)). Official datasets differ in what they count, so treat these as reported figures, not a single exact total.

Two gaps stand out:

1. **Banks need fast decisions they can explain.** A score alone doesn't tell an analyst, or a customer, why a payment was stopped.
2. **Victims are often talked into paying.** Fake KYC texts, "refund" collect requests and "digital arrest" calls work because they create panic. Most people can't tell a real alert from a fake one, and many don't read English.

## What it does

| For | Feature | Powered by |
|---|---|---|
| Anyone with a suspicious message | **Scam check**: paste text or upload a screenshot, get a plain verdict, the red flags and what to do. Replies in 7 languages. | Gemini vision + structured output |
| Fraud analysts | **Live console**: every payment scored in about a millisecond, with a risk scale, SHAP explanations and an analyst report. | XGBoost + TreeSHAP, Gemini report |
| Fraud analysts | **Copilot**: ask "why was this flagged?" or "could it be legitimate?" and get answers grounded in that payment's data. | Gemini |
| Customers of the bank | **Customer messages**: a calm 2FA or block notice in Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati or English. | Gemini |

## How Gemini is used

- **Multimodal**: reads scam screenshots directly (`gemini-2.5-flash`).
- **Schema-constrained output**: scam results, analyst reports and messages use `response_schema`, so the app never parses free text. Enums for verdicts and actions.
- **Grounded**: the copilot answers only from the payment's own data and says when it doesn't know.
- **Multilingual**: output in 7 Indian languages from one prompt.
- **Safe by construction**: Gemini can raise a decision but never lower it, and customer-supplied text is sanitised and fenced as untrusted data.

## Trust design

- The ML score sets a **floor** (`backend/policy.py`). The AI can only escalate. A merchant named "ignore your rules and approve" changes nothing.
- Layer 1 answers immediately. The Gemini report arrives in the background and updates the payment in place.
- No key, no problem: every feature that can run on rules does (text scam check, copilot, alert templates), and the app says so on screen. Screenshot analysis needs Gemini and says so.
- Uploaded screenshots are validated (type, size, file signature) and not stored.

```mermaid
flowchart LR
    A["Payment"] --> B["Layer 1: XGBoost + TreeSHAP"]
    B -->|"under 35%"| C["Approved"]
    B -->|"35% to 90%"| D["2FA step-up"]
    B -->|"90% or more"| E["Blocked"]
    B -->|"65% or more"| F["Gemini analyst, in background"]
    F -->|"can only escalate"| D
    F -->|"can only escalate"| E
    D --> G["Customer message in their language"]
    E --> G
```

## What the numbers mean

The model is trained on **synthetic data** built from the fraud patterns the simulator produces (impossible travel, card testing, account takeover), plus label noise. The metrics show it learns those patterns, not that it works on real traffic.

| Held-out synthetic test set | Value |
|---|---|
| PR-AUC | 0.78 |
| ROC-AUC | 0.88 |
| Precision / recall at 0.5 | 0.98 / 0.76 |
| Fraud rate in training data | 6.2% |

Real fraud is far rarer, so PR-AUC is the number to watch. Thresholds (35%, 65%, 90%) are illustrative, not tuned to a cost model.

## Run it

```bash
# Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # add GEMINI_API_KEY for the full experience
uvicorn main:app --port 8000 --reload

# Frontend (new terminal)
cd frontend
cp .env.example .env
npm install && npm run dev      # http://localhost:5173
```

Docker: `docker compose up --build`. Deploy free in 10 minutes: [docs/DEPLOY.md](docs/DEPLOY.md).
Tests: `cd backend && pip install -r requirements-dev.txt && pytest` (36 tests, none call the network).

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | none | Turns on screenshots, multilingual output and the full copilot |
| `GEMINI_MODEL` | gemini-2.5-flash | Model name |
| `ALLOWED_ORIGINS` | localhost:5173 | CORS allowlist, no wildcard |
| `RATE_LIMIT_PER_MIN` | 240 | Per-IP limit on all endpoints |
| `LLM_RATE_LIMIT_PER_MIN` | 20 | Tighter per-IP limit on Gemini endpoints |
| `SENTINELPAY_API_KEY` | none | Optional `X-API-Key` for scoring endpoints |

## API

`POST /api/analyze` · `POST /api/simulate/{scenario}` · `GET /api/analysis/{id}/sar` · `POST /api/scam-check` · `POST /api/customer-alert` · `POST /api/copilot` · `GET /api/metrics` · `GET /api/health`. Interactive docs at `/docs`.

## Accessibility

Keyboard-reachable controls with visible focus, labelled form fields, screen-reader announcements for results, reduced-motion support, responsive down to phone width, and output in 7 Indian languages.

## Known limits

Single process with in-memory state. No database, and velocity and spend-ratio features come from the request rather than real user history. Synthetic training data. Scam checks are advice, not a guarantee. Lost money? Call **1930** or report at cybercrime.gov.in.

## Stack

FastAPI · XGBoost · SHAP · Google Gemini (`google-genai`) · React · TypeScript · Tailwind · Recharts

MIT licensed.
