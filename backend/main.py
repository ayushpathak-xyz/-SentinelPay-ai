"""SentinelPay AI — FastAPI hybrid fraud detection server (Layer 1 ML+SHAP, Layer 2 Gemini)."""

from __future__ import annotations

import asyncio
import hmac
import logging
import os
import time
import uuid
from collections import OrderedDict, defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import shap
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from ai_analyst import AIAnalystService
from assistants import AssistantError, AssistantService
from schemas import (
    AIAnalystReport,
    AlertRequest,
    AlertResponse,
    AnalysisResponse,
    CopilotRequest,
    CopilotResponse,
    MetricsResponse,
    ScamCheckRequest,
    ScamCheckResult,
    SarUpdate,
    ShapContribution,
    TransactionFeatures,
    TransactionInput,
)
from policy import ANALYST_THRESHOLD, layer1_action, resolve_action, status_for
from simulator import build_simulated_transaction
from train_model import FEATURE_NAMES, MODEL_PATH, ensure_model_artifacts

load_dotenv(Path(__file__).resolve().parent / ".env")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s - %(message)s",
)
logger = logging.getLogger("sentinelpay.api")

FEATURE_LABELS: dict[str, str] = {
    "amount": "Transaction Amount",
    "hour_of_day": "Hour of Day",
    "tx_count_last_10min": "10m Velocity Burst",
    "distance_from_last_tx_km": "Geo-Jump Distance",
    "amount_ratio_to_user_avg": "Spend Ratio vs Avg",
    "is_new_device": "New Device Flag",
    "is_international": "Cross-Border Flag",
    "merchant_risk_score": "Merchant Risk Score",
}


def _format_feature_value(feature: str, value: float) -> str:
    if feature == "amount":
        return f"₹{value:,.0f}"
    if feature == "hour_of_day":
        return f"{int(value):02d}:00"
    if feature == "tx_count_last_10min":
        return f"{int(value)} tx / 10m"
    if feature == "distance_from_last_tx_km":
        return f"{value:,.1f} km"
    if feature == "amount_ratio_to_user_avg":
        return f"{value:.1f}x avg"
    if feature in {"is_new_device", "is_international"}:
        return "Yes" if int(round(value)) == 1 else "No"
    if feature == "merchant_risk_score":
        return f"{value:.2f}"
    return f"{value:.2f}"


class FraudEngineState:
    def __init__(self) -> None:
        self.model: Any = None
        self.explainer: Any = None
        self.metrics: dict[str, Any] = {}
        self.analyst: AIAnalystService | None = None
        self.assistants: AssistantService | None = None
        self.total_scanned: int = 0
        self.total_flagged: int = 0
        self.cumulative_ml_latency_ms: float = 0.0
        # Layer 2 results keyed by transaction id (bounded, in-memory, single process)
        self.sar_results: OrderedDict[str, SarUpdate] = OrderedDict()
        self.background_tasks: set[asyncio.Task[None]] = set()
        self.rate_hits: dict[str, deque[float]] = defaultdict(deque)
        self.llm_hits: dict[str, deque[float]] = defaultdict(deque)

    def load(self) -> None:
        self.metrics = ensure_model_artifacts()
        self.model = joblib.load(MODEL_PATH)
        self.explainer = shap.TreeExplainer(self.model)
        self.analyst = AIAnalystService()
        self.assistants = AssistantService(self.analyst)

        # Warm up XGBoost + SHAP C++ kernels so first real call stays sub-50ms
        warmup_vec = np.zeros((1, len(FEATURE_NAMES)), dtype=np.float32)
        _ = self.model.predict_proba(warmup_vec)
        _ = self.explainer.shap_values(warmup_vec)
        logger.info(
            "SentinelPay Engine ready | ROC-AUC=%.4f | Gemini=%s",
            self.metrics.get("roc_auc", 0.0),
            self.analyst.is_gemini_configured,
        )


state = FraudEngineState()


@asynccontextmanager
async def lifespan(_: FastAPI):
    state.load()
    yield


app = FastAPI(
    title="SentinelPay AI — Hybrid Fraud Detection API",
    version="1.0.0",
    description="Two-layer real-time fraud scoring (XGBoost + SHAP) and Gemini 2.5 Flash SAR analyst.",
    lifespan=lifespan,
)

allowed_origins_env = os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
)
allowed_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-API-Key"],
)

RATE_LIMIT_PER_MIN = int(os.getenv("RATE_LIMIT_PER_MIN", "240"))
LLM_RATE_LIMIT_PER_MIN = int(os.getenv("LLM_RATE_LIMIT_PER_MIN", "20"))
API_KEY = (os.getenv("SENTINELPAY_API_KEY") or "").strip()
MAX_STORED_SAR = 500


@app.middleware("http")
async def rate_limit(request: Request, call_next):
    """Sliding-window limiter per client IP (in-memory; put a real gateway in front for production)."""
    if request.method == "OPTIONS" or request.url.path == "/api/health":
        return await call_next(request)
    ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    hits = state.rate_hits[ip]
    while hits and now - hits[0] > 60.0:
        hits.popleft()
    if len(hits) >= RATE_LIMIT_PER_MIN:
        retry = max(1, int(60.0 - (now - hits[0])))
        return JSONResponse(
            status_code=429,
            content={"detail": f"Rate limit of {RATE_LIMIT_PER_MIN} requests/min exceeded."},
            headers={"Retry-After": str(retry)},
        )
    hits.append(now)
    return await call_next(request)


def llm_rate_limit(request: Request) -> None:
    """Tighter per-IP limit for endpoints that spend Gemini quota."""
    ip = request.client.host if request.client else "unknown"
    now = time.monotonic()
    hits = state.llm_hits[ip]
    while hits and now - hits[0] > 60.0:
        hits.popleft()
    if len(hits) >= LLM_RATE_LIMIT_PER_MIN:
        raise HTTPException(
            status_code=429,
            detail=f"AI features are limited to {LLM_RATE_LIMIT_PER_MIN} requests/min. Try again shortly.",
            headers={"Retry-After": "30"},
        )
    hits.append(now)


def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    """If SENTINELPAY_API_KEY is set, scoring endpoints require a matching X-API-Key header."""
    if API_KEY and not hmac.compare_digest(x_api_key or "", API_KEY):
        raise HTTPException(status_code=401, detail="Missing or invalid X-API-Key")


def _extract_shap_vector(raw_shap: Any) -> np.ndarray:
    """Normalize SHAP output across versions into a 1D array of length len(FEATURE_NAMES)."""
    if isinstance(raw_shap, list):
        arr = np.asarray(raw_shap[-1])
    else:
        arr = np.asarray(raw_shap)
    if arr.ndim == 3:
        arr = arr[0, :, -1]
    elif arr.ndim == 2:
        arr = arr[0]
    return arr.astype(float)


def _score_layer_1(tx: TransactionInput) -> tuple[float, float, list[ShapContribution]]:
    """Run Layer 1 XGBoost inference and SHAP feature attribution in <50ms."""
    t0 = time.perf_counter()

    raw_values = [float(getattr(tx, name)) for name in FEATURE_NAMES]
    X_vec = np.array([raw_values], dtype=np.float32)

    risk_prob = float(state.model.predict_proba(X_vec)[0, 1])
    shap_raw = state.explainer.shap_values(X_vec)
    shap_vec = _extract_shap_vector(shap_raw)

    total_abs = float(np.sum(np.abs(shap_vec))) or 1.0

    # Rank risk-increasing contributors first; fall back to largest absolute contributors
    indexed = list(enumerate(shap_vec))
    positive_sorted = sorted(
        [(idx, val) for idx, val in indexed if val > 0],
        key=lambda item: item[1],
        reverse=True,
    )
    if len(positive_sorted) >= 3:
        top_items = positive_sorted[:3]
    else:
        top_items = sorted(indexed, key=lambda item: abs(item[1]), reverse=True)[:3]

    top_factors = [
        ShapContribution(
            feature=FEATURE_NAMES[idx],
            label=FEATURE_LABELS[FEATURE_NAMES[idx]],
            value=raw_values[idx],
            formatted_value=_format_feature_value(FEATURE_NAMES[idx], raw_values[idx]),
            shap_value=round(float(val), 4),
            impact_pct=round(abs(float(val)) / total_abs * 100.0, 1),
            direction="increases_risk" if val >= 0 else "reduces_risk",
        )
        for idx, val in top_items
    ]

    ml_latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    return round(risk_prob, 4), ml_latency_ms, top_factors


def _store_sar(update: SarUpdate) -> None:
    state.sar_results[update.transaction_id] = update
    while len(state.sar_results) > MAX_STORED_SAR:
        state.sar_results.popitem(last=False)


def _schedule_sar(
    tx: TransactionInput, risk_score: float, top_shap: list[ShapContribution]
) -> None:
    async def _job() -> None:
        assert state.analyst is not None
        report: AIAnalystReport = await state.analyst.analyze(tx, risk_score, top_shap)
        final_action = resolve_action(risk_score, report.recommended_action)
        _store_sar(
            SarUpdate(
                transaction_id=tx.transaction_id or "",
                ready=True,
                status=status_for(final_action),
                recommended_action=final_action,
                ai_analyst=report.model_copy(update={"recommended_action": final_action}),
            )
        )

    task = asyncio.create_task(_job())
    state.background_tasks.add(task)
    task.add_done_callback(state.background_tasks.discard)


async def _run_hybrid_pipeline(tx: TransactionInput) -> AnalysisResponse:
    total_start = time.perf_counter()

    # Fill optional metadata defaults when direct API calls omit display fields
    default_prev_loc = (
        "prior terminal"
        if tx.distance_from_last_tx_km >= 50
        else (tx.location or "Mumbai, IN")
    )
    enriched_tx = tx.model_copy(
        update={
            "transaction_id": tx.transaction_id or f"TXN-{uuid.uuid4().hex[:8].upper()}",
            "user_id": tx.user_id or "USR-API-01",
            "customer_name": tx.customer_name or "Cardholder Account",
            "location": tx.location or "Mumbai, IN",
            "previous_location": tx.previous_location or default_prev_loc,
            "merchant": tx.merchant or "Direct Merchant Gateway",
            "payment_method": tx.payment_method or "UPI",
            "scenario_tag": tx.scenario_tag or "custom",
            "timestamp": tx.timestamp or datetime.now(timezone.utc).isoformat(),
        }
    )

    # CPU-bound XGBoost + SHAP runs in a worker thread so the event loop stays free.
    risk_score, ml_latency_ms, top_shap = await asyncio.to_thread(_score_layer_1, enriched_tx)

    assert state.analyst is not None
    # The ML score alone fixes a floor decision. The analyst can only escalate it.
    base_action = layer1_action(risk_score)
    recommended_action = base_action
    status = status_for(base_action)

    if risk_score < ANALYST_THRESHOLD:
        ai_report = await state.analyst.analyze(enriched_tx, risk_score, top_shap)
    elif state.analyst.is_gemini_configured:
        # Layer 2 runs in the background; the response returns immediately.
        ai_report = state.analyst.pending_report(base_action)
        _schedule_sar(enriched_tx, risk_score, top_shap)
    else:
        ai_report = await state.analyst.analyze(enriched_tx, risk_score, top_shap)
        recommended_action = resolve_action(risk_score, ai_report.recommended_action)
        status = status_for(recommended_action)

    state.total_scanned += 1
    state.cumulative_ml_latency_ms += ml_latency_ms
    if status != "APPROVED":
        state.total_flagged += 1

    total_latency_ms = round((time.perf_counter() - total_start) * 1000.0, 2)

    return AnalysisResponse(
        transaction_id=enriched_tx.transaction_id or "",
        user_id=enriched_tx.user_id or "",
        customer_name=enriched_tx.customer_name or "Cardholder Account",
        location=enriched_tx.location or "",
        previous_location=enriched_tx.previous_location,
        merchant=enriched_tx.merchant or "",
        payment_method=enriched_tx.payment_method or "",
        timestamp=enriched_tx.timestamp or "",
        scenario_tag=enriched_tx.scenario_tag or "custom",
        features=TransactionFeatures(
            amount=enriched_tx.amount,
            hour_of_day=enriched_tx.hour_of_day,
            tx_count_last_10min=enriched_tx.tx_count_last_10min,
            distance_from_last_tx_km=enriched_tx.distance_from_last_tx_km,
            amount_ratio_to_user_avg=enriched_tx.amount_ratio_to_user_avg,
            is_new_device=enriched_tx.is_new_device,
            is_international=enriched_tx.is_international,
            merchant_risk_score=enriched_tx.merchant_risk_score,
        ),
        risk_score=risk_score,
        risk_percentage=int(round(risk_score * 100)),
        status=status,
        recommended_action=recommended_action,
        ml_latency_ms=ml_latency_ms,
        total_latency_ms=total_latency_ms,
        top_shap_factors=top_shap,
        ai_analyst=ai_report,
    )


@app.get("/api/health")
async def health_check() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "SentinelPay AI",
        "model_loaded": state.model is not None,
        "gemini_enabled": state.analyst.is_gemini_configured if state.analyst else False,
    }


@app.post("/api/analyze", response_model=AnalysisResponse, dependencies=[Depends(require_api_key)])
async def analyze_transaction(tx: TransactionInput) -> AnalysisResponse:
    """Score a transaction with Layer 1 and return at once; Layer 2 (Gemini SAR) completes in the background."""
    if state.model is None or state.explainer is None:
        raise HTTPException(status_code=503, detail="ML model is still initializing")
    return await _run_hybrid_pipeline(tx)


@app.post(
    "/api/simulate/{scenario}",
    response_model=AnalysisResponse,
    dependencies=[Depends(require_api_key)],
)
async def simulate_scenario(scenario: str) -> AnalysisResponse:
    """Generate a realistic scenario payload and run it through the hybrid fraud pipeline."""
    if state.model is None or state.explainer is None:
        raise HTTPException(status_code=503, detail="ML model is still initializing")
    try:
        tx = build_simulated_transaction(scenario)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return await _run_hybrid_pipeline(tx)


@app.get(
    "/api/analysis/{transaction_id}/sar",
    response_model=SarUpdate,
    dependencies=[Depends(require_api_key)],
)
async def get_sar(transaction_id: str) -> SarUpdate:
    """Poll for the Layer 2 analyst result of a transaction."""
    return state.sar_results.get(transaction_id) or SarUpdate(
        transaction_id=transaction_id, ready=False
    )


@app.get("/api/metrics", response_model=MetricsResponse)
async def get_metrics() -> MetricsResponse:
    """Return offline model evaluation metrics and live average inference latency."""
    avg_latency = (
        round(state.cumulative_ml_latency_ms / state.total_scanned, 2)
        if state.total_scanned > 0
        else 0.0
    )
    return MetricsResponse(
        precision=float(state.metrics.get("precision", 0.0)),
        recall=float(state.metrics.get("recall", 0.0)),
        f1_score=float(state.metrics.get("f1_score", 0.0)),
        roc_auc=float(state.metrics.get("roc_auc", 0.0)),
        avg_inference_latency_ms=avg_latency,
        total_scanned=state.total_scanned,
        total_flagged=state.total_flagged,
        dataset_size=int(state.metrics.get("dataset_size", 0)),
        fraud_rate=float(state.metrics.get("fraud_rate", 0.0)),
        gemini_enabled=state.analyst.is_gemini_configured if state.analyst else False,
        trained_at=str(state.metrics.get("trained_at", "")),
        pr_auc=float(state.metrics.get("pr_auc", 0.0)),
        data_source=str(state.metrics.get("data_source", "synthetic")),
    )


def _assistants() -> AssistantService:
    if state.assistants is None:
        raise HTTPException(status_code=503, detail="Service is still starting")
    return state.assistants


@app.post(
    "/api/scam-check",
    response_model=ScamCheckResult,
    dependencies=[Depends(require_api_key), Depends(llm_rate_limit)],
)
async def scam_check(req: ScamCheckRequest) -> ScamCheckResult:
    """Check a pasted message or a screenshot for scam patterns (Gemini multimodal)."""
    try:
        return await _assistants().scam_check(req)
    except AssistantError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@app.post(
    "/api/customer-alert",
    response_model=AlertResponse,
    dependencies=[Depends(require_api_key), Depends(llm_rate_limit)],
)
async def customer_alert(req: AlertRequest) -> AlertResponse:
    """Write the customer-facing notification for a decision, in the customer's language."""
    return await _assistants().customer_alert(req)


@app.post(
    "/api/copilot",
    response_model=CopilotResponse,
    dependencies=[Depends(require_api_key), Depends(llm_rate_limit)],
)
async def copilot(req: CopilotRequest) -> CopilotResponse:
    """Answer an analyst's question about one payment, grounded in its data."""
    return await _assistants().copilot(req)
