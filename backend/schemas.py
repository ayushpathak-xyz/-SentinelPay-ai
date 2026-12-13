"""Pydantic schemas for FraudShield AI requests and responses."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field

InvestigationStatus = Literal[
    "UNREVIEWED",
    "UNDER_REVIEW",
    "VERIFIED_FRAUD",
    "FALSE_POSITIVE",
]
RiskClassification = Literal["LOW_RISK", "ELEVATED_RISK", "HIGH_RISK"]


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
    risk_classification: RiskClassification = "LOW_RISK"
    status: Literal["APPROVED", "2FA REQUIRED", "BLOCKED"]
    recommended_action: Literal["APPROVE", "CHALLENGE_2FA", "FREEZE_ACCOUNT"]
    investigation_status: InvestigationStatus = "UNREVIEWED"
    investigation_note: Optional[str] = None
    reviewed_at: Optional[str] = None
    ml_latency_ms: float
    total_latency_ms: float
    top_shap_factors: list[ShapContribution]
    all_shap_factors: list[ShapContribution] = Field(default_factory=list)
    ai_analyst: AIAnalystReport


class InvestigationUpdateRequest(BaseModel):
    investigation_status: InvestigationStatus
    investigation_note: Optional[str] = Field(default=None, max_length=500)


class RiskDistribution(BaseModel):
    low: int
    medium: int
    high: int


class CategoryBreakdownItem(BaseModel):
    category: str
    label: str
    count: int
    flagged_count: int
    total_amount: float
    avg_risk_pct: float


class TrendPoint(BaseModel):
    transaction_id: str
    time: str
    risk_pct: int
    amount: float
    status: str
    scenario_tag: str


class DashboardSummaryResponse(BaseModel):
    total_transactions: int
    fraudulent_transactions: int
    blocked_count: int
    challenge_count: int
    verified_fraud_count: int
    false_positive_count: int
    flagged_transaction_value: float
    avg_ml_latency_ms: float
    risk_distribution: RiskDistribution
    category_breakdown: list[CategoryBreakdownItem]
    fraud_trend: list[TrendPoint]
    recent_suspicious: list[AnalysisResponse]


class SettingsResponse(BaseModel):
    challenge_threshold: float
    high_risk_threshold: float
    auto_trigger_ai: bool
    model_name: str
    gemini_model: str
    gemini_enabled: bool
    roc_auc: float
    precision: float
    recall: float
    f1_score: float
    dataset_size: int
    trained_at: str


class SettingsUpdateRequest(BaseModel):
    challenge_threshold: Optional[float] = Field(default=None, ge=0.1, le=0.6)
    high_risk_threshold: Optional[float] = Field(default=None, ge=0.45, le=0.95)
    auto_trigger_ai: Optional[bool] = None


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
