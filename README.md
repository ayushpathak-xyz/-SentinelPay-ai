# SentinelPay AI — Real-Time Fraud Detection & Risk Command Center (PS14)

A production-grade FinTech Security Operations Center (SOC) monorepo for real-time payment fraud detection, explainable AI (XAI) risk scoring, live transaction simulation, and analyst alert triage.

## Architecture

- **`/server`**: Node.js, TypeScript, Express, Prisma ORM, PostgreSQL, Socket.io, Zod
  - Deterministic + statistical hybrid fraud scoring engine (`VELOCITY_SPIKE`, `AMOUNT_ANOMALY`, `GEO_MISMATCH`, `NEW_DEVICE`)
  - REST APIs for transaction evaluation, analytics summaries, account baselines, alert resolution, and live attack simulation
  - WebSocket (`txn:new`, `alert:resolved`) broadcasting via Socket.io
- **`/client`**: React 18, Vite, TypeScript, Tailwind CSS, `lucide-react`, `recharts`, `socket.io-client`
  - Dark Obsidian SOC Command Center UI with live transaction stream, XAI Risk Gauge & Baseline Inspector, Analyst Triage controls, and Recharts analytics.

---

## Prerequisites

- **Node.js** `>= 20`
- **PostgreSQL** `>= 14` (local installation or Docker via `docker compose up -d`)

---

## Setup & Running Locally

### 1. Start PostgreSQL (Optional Docker)
If you don't have PostgreSQL running locally:
```bash
docker compose up -d
```

### 2. Configure & Start `/server`
```bash
cd server
cp .env.example .env
# Edit .env if your PostgreSQL credentials differ:
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/sentinelpay?schema=public"

npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```
The server will start on `http://localhost:4000`.

### 3. Start `/client`
In a new terminal:
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Key Features & API Endpoints

- `POST /api/transactions/evaluate` — Evaluate & persist a payment transaction with Zod validation
- `GET /api/transactions` — List transactions with `status`, `riskLevel`, and `search` filters
- `GET /api/accounts` — List seeded user accounts and baselines
- `GET /api/analytics/summary` — Real-time KPIs, time-series volume, and attack vector breakdown
- `GET /api/alerts` & `PATCH /api/alerts/:id/resolve` — Resolve alerts (`CONFIRMED_FRAUD` / `FALSE_POSITIVE`)
- `POST /api/simulator/toggle` & `GET /api/simulator/status` — Toggle 1.8s live Indian payment stream
- `POST /api/simulator/attack` — Trigger `ACCOUNT_TAKEOVER`, `IMPOSSIBLE_TRAVEL`, `CARD_TESTING_VELOCITY`, or `MANUAL_CUSTOM` scenarios
