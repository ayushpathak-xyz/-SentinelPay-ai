"""Pydantic schemas for SentinelPay AI requests and responses."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


class TransactionFeatures(BaseModel):
    amount: float = Field(..., gt=0, description="Transaction amount in INR")
    hour_of_day: int = Field(..., ge=0, le=23, description="Hour of day (0-23)")
    tx_count_last_10min: int = Field(..., ge=0, description="Transactions in last 10 minutes")
    distance_from_last_tx_km: float = Field(..., ge=0, description="Distance from previous transaction in km")
    amount_ratio_to_user_avg: float = Field(..., gt=0, description="Ratio of transaction amount to user average")
    is_new_device: int = Field(..., ge=0, le=1, description="1 if unseen device fingerprint, else 0")
    is_international: int = Field(..., ge=0, le=1, description="1 if cross-border merchant, else 0")
    merchant_risk_score: float = Field(..., ge=0.0, le=1.0, description="Merchant historical risk score (0-1)")


class TransactionInput(TransactionFeatures):
    transaction_id: Optional[str] = None
    user_id: Optional[str] = None
    customer_name: Optional[str] = None
    location: Optional[str] = None
    previous_location: Optional[str] = None
    merchant: Optional[str] = None
    payment_method: Optional[str] = None
    scenario_tag: Optional[str] = None
    timestamp: Optional[str] = None


class ShapContribution(BaseModel):
    feature: str
    label: str
    value: float
    formatted_value: str
    shap_value: float
    impact_pct: float
    direction: Literal["increases_risk", "reduces_risk"]


class AIAnalystReport(BaseModel):
    triggered: bool
    source: Literal["gemini-2.5-flash", "rule-based-fallback", "skipped"]
    summary: str
    recommended_action: Literal["APPROVE", "CHALLENGE_2FA", "FREEZE_ACCOUNT"]
    analyst_latency_ms: float


class AnalysisResponse(BaseModel):
    transaction_id: str
    user_id: str
    customer_name: str
    location: str
    previous_location: Optional[str] = None
    merchant: str
    payment_method: str
    timestamp: str
    scenario_tag: str
    features: TransactionFeatures
    risk_score: float
    risk_percentage: int
    status: Literal["APPROVED", "2FA REQUIRED", "BLOCKED"]
    recommended_action: Literal["APPROVE", "CHALLENGE_2FA", "FREEZE_ACCOUNT"]
    ml_latency_ms: float
    total_latency_ms: float
    top_shap_factors: list[ShapContribution]
    ai_analyst: AIAnalystReport


class MetricsResponse(BaseModel):
    precision: float
    recall: float
    f1_score: float
    roc_auc: float
    avg_inference_latency_ms: float
    total_scanned: int
    total_flagged: int
    dataset_size: int
    fraud_rate: float
    gemini_enabled: bool
    trained_at: str
