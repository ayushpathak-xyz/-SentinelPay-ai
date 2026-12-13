"""Pydantic schemas for SentinelPay AI requests and responses."""

from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel, Field


class TransactionFeatures(BaseModel):
    amount: float = Field(..., gt=0, le=10_000_000, description="Transaction amount in INR")
    hour_of_day: int = Field(..., ge=0, le=23, description="Hour of day (0-23)")
    tx_count_last_10min: int = Field(..., ge=0, le=500, description="Transactions in last 10 minutes")
    distance_from_last_tx_km: float = Field(..., ge=0, le=20_000, description="Distance from previous transaction in km")
    amount_ratio_to_user_avg: float = Field(..., gt=0, le=1000, description="Ratio of transaction amount to user average")
    is_new_device: int = Field(..., ge=0, le=1, description="1 if unseen device fingerprint, else 0")
    is_international: int = Field(..., ge=0, le=1, description="1 if cross-border merchant, else 0")
    merchant_risk_score: float = Field(..., ge=0.0, le=1.0, description="Merchant historical risk score (0-1)")


class TransactionInput(TransactionFeatures):
    transaction_id: Optional[str] = Field(default=None, max_length=80)
    user_id: Optional[str] = Field(default=None, max_length=80)
    customer_name: Optional[str] = Field(default=None, max_length=80)
    location: Optional[str] = Field(default=None, max_length=80)
    previous_location: Optional[str] = Field(default=None, max_length=80)
    merchant: Optional[str] = Field(default=None, max_length=80)
    payment_method: Optional[str] = Field(default=None, max_length=80)
    scenario_tag: Optional[str] = Field(default=None, max_length=80)
    timestamp: Optional[str] = Field(default=None, max_length=80)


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
    source: Literal["gemini-2.5-flash", "rule-based-fallback", "skipped", "pending"]
    summary: str
    recommended_action: Literal["APPROVE", "CHALLENGE_2FA", "FREEZE_ACCOUNT"]
    analyst_latency_ms: float


class AnalysisResponse(BaseModel):
    transaction_id: str
    user_id: str
    customer_name: str
    location: str
    previous_location: Optional[str] = Field(default=None, max_length=80)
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
    pr_auc: float = 0.0
    data_source: str = "synthetic"


class SarUpdate(BaseModel):
    """Result of the asynchronous Layer 2 analyst for one transaction."""

    transaction_id: str
    ready: bool
    status: Optional[Literal["APPROVED", "2FA REQUIRED", "BLOCKED"]] = None
    recommended_action: Optional[Literal["APPROVE", "CHALLENGE_2FA", "FREEZE_ACCOUNT"]] = None
    ai_analyst: Optional[AIAnalystReport] = None


# ---------------------------------------------------------------------------
# Gemini-powered assistants: scam check, customer alert, analyst copilot
# ---------------------------------------------------------------------------
Language = Literal["en", "hi", "bn", "ta", "te", "mr", "gu"]
LANGUAGE_NAMES: dict[str, str] = {
    "en": "English", "hi": "Hindi", "bn": "Bengali", "ta": "Tamil",
    "te": "Telugu", "mr": "Marathi", "gu": "Gujarati",
}


class ScamAssessment(BaseModel):
    """Schema Gemini must return (also the shape of the API result minus `source`)."""

    verdict: Literal["SCAM", "SUSPICIOUS", "LIKELY_SAFE"]
    confidence: float = Field(..., ge=0.0, le=1.0)
    scam_type: str = Field(..., max_length=80)
    red_flags: list[str] = Field(..., max_length=6)
    what_to_do: list[str] = Field(..., max_length=5)
    explanation: str = Field(..., max_length=500)


class ScamCheckRequest(BaseModel):
    text: Optional[str] = Field(default=None, max_length=4000)
    image_base64: Optional[str] = Field(default=None, max_length=7_500_000)
    image_mime: Optional[Literal["image/png", "image/jpeg", "image/webp"]] = None
    language: Language = "en"


class ScamCheckResult(ScamAssessment):
    source: Literal["gemini-2.5-flash", "rule-based-fallback"]
    language: Language = "en"
    analyzed_image: bool = False


class AlertRequest(BaseModel):
    status: Literal["APPROVED", "2FA REQUIRED", "BLOCKED"]
    amount: float = Field(..., gt=0, le=10_000_000)
    merchant: str = Field(default="the merchant", max_length=80)
    reasons: list[str] = Field(default_factory=list, max_length=3)
    language: Language = "en"


class AlertResponse(BaseModel):
    language: Language
    message: str
    source: Literal["gemini-2.5-flash", "template"]


class ChatTurn(BaseModel):
    role: Literal["analyst", "copilot"]
    text: str = Field(..., max_length=800)


class CopilotContext(BaseModel):
    transaction_id: str = Field(..., max_length=80)
    status: Literal["APPROVED", "2FA REQUIRED", "BLOCKED"]
    risk_percentage: int = Field(..., ge=0, le=100)
    features: TransactionFeatures
    top_shap_factors: list[ShapContribution] = Field(..., max_length=5)
    analyst_summary: str = Field(default="", max_length=800)
    customer_name: Optional[str] = Field(default=None, max_length=80)
    merchant: Optional[str] = Field(default=None, max_length=80)
    location: Optional[str] = Field(default=None, max_length=80)


class CopilotRequest(BaseModel):
    transaction: CopilotContext
    question: str = Field(..., min_length=2, max_length=400)
    history: list[ChatTurn] = Field(default_factory=list, max_length=6)
    language: Language = "en"


class CopilotResponse(BaseModel):
    answer: str
    source: Literal["gemini-2.5-flash", "rule-based-fallback"]
