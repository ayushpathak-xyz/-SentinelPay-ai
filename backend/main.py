"""SentinelPay AI — FastAPI Hybrid Fraud Detection Server (Layer 1 ML+SHAP + Layer 2 Gemini)."""

from __future__ import annotations

import logging
import os
import time
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import shap
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from ai_analyst import AIAnalystService
from schemas import (
    AnalysisResponse,
    MetricsResponse,
    ShapContribution,
    TransactionFeatures,
    TransactionInput,
)
from simulator import build_simulated_transaction
from train_model import FEATURE_NAMES, MODEL_PATH, SCALER_PATH, ensure_model_artifacts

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
        self.scaler: Any = None
        self.explainer: Any = None
        self.metrics: dict[str, Any] = {}
        self.analyst: AIAnalystService | None = None
        self.total_scanned: int = 0
        self.total_flagged: int = 0
        self.cumulative_ml_latency_ms: float = 0.0

    def load(self) -> None:
        self.metrics = ensure_model_artifacts()
        self.model = joblib.load(MODEL_PATH)
        self.scaler = joblib.load(SCALER_PATH)
        self.explainer = shap.TreeExplainer(self.model)
        self.analyst = AIAnalystService()

        # Warm up XGBoost + SHAP C++ kernels so first real call stays sub-50ms
        warmup_vec = np.zeros((1, len(FEATURE_NAMES)), dtype=np.float32)
        warmup_scaled = self.scaler.transform(warmup_vec)
        _ = self.model.predict_proba(warmup_scaled)
        _ = self.explainer.shap_values(warmup_scaled)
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
    allow_origins=allowed_origins + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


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
    X_scaled = state.scaler.transform(X_vec)

    risk_prob = float(state.model.predict_proba(X_scaled)[0, 1])
    shap_raw = state.explainer.shap_values(X_scaled)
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

    risk_score, ml_latency_ms, top_shap = _score_layer_1(enriched_tx)

    assert state.analyst is not None
    ai_report = await state.analyst.analyze(enriched_tx, risk_score, top_shap)

    if risk_score >= 0.65:
        recommended_action = ai_report.recommended_action
        if recommended_action == "FREEZE_ACCOUNT":
            status = "BLOCKED"
        elif recommended_action == "CHALLENGE_2FA":
            status = "2FA REQUIRED"
        else:
            status = "APPROVED"
    elif risk_score >= 0.35:
        recommended_action = "CHALLENGE_2FA"
        status = "2FA REQUIRED"
    else:
        recommended_action = "APPROVE"
        status = "APPROVED"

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


@app.post("/api/analyze", response_model=AnalysisResponse)
async def analyze_transaction(tx: TransactionInput) -> AnalysisResponse:
    """Score a transaction in <50ms (Layer 1) and run Gemini SAR if risk_score >= 0.65 (Layer 2)."""
    if state.model is None or state.explainer is None:
        raise HTTPException(status_code=503, detail="ML model is still initializing")
    return await _run_hybrid_pipeline(tx)


@app.post("/api/simulate/{scenario}", response_model=AnalysisResponse)
async def simulate_scenario(scenario: str) -> AnalysisResponse:
    """Generate a realistic scenario payload and run it through the hybrid fraud pipeline."""
    if state.model is None or state.explainer is None:
        raise HTTPException(status_code=503, detail="ML model is still initializing")
    try:
        tx = build_simulated_transaction(scenario)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return await _run_hybrid_pipeline(tx)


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
    )
