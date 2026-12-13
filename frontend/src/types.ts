export type NavSection =
  | 'overview'
  | 'transactions'
  | 'fraud-detection'
  | 'attack-simulator'
  | 'ai-investigation'
  | 'settings';

export type TransactionStatus = 'APPROVED' | '2FA REQUIRED' | 'BLOCKED';
export type RecommendedAction = 'APPROVE' | 'CHALLENGE_2FA' | 'FREEZE_ACCOUNT';
export type InvestigationStatus =
  | 'UNREVIEWED'
  | 'UNDER_REVIEW'
  | 'VERIFIED_FRAUD'
  | 'FALSE_POSITIVE';
export type RiskClassification = 'LOW_RISK' | 'ELEVATED_RISK' | 'HIGH_RISK';
export type SimulationScenario =
  | 'normal'
  | 'impossible_travel'
  | 'card_testing'
  | 'account_takeover';

export interface TransactionFeatures {
  amount: number;
  hour_of_day: number;
  tx_count_last_10min: number;
  distance_from_last_tx_km: number;
  amount_ratio_to_user_avg: number;
  is_new_device: number;
  is_international: number;
  merchant_risk_score: number;
}

export interface CustomTransactionInput extends TransactionFeatures {
  customer_name?: string;
  location?: string;
  previous_location?: string;
  merchant?: string;
  payment_method?: string;
}

export interface ShapContribution {
  feature: string;
  label: string;
  value: number;
  formatted_value: string;
  shap_value: number;
  impact_pct: number;
  direction: 'increases_risk' | 'reduces_risk';
}

export interface AIAnalystReport {
  triggered: boolean;
  source: 'gemini-2.5-flash' | 'rule-based-fallback' | 'skipped';
  summary: string;
  recommended_action: RecommendedAction;
  analyst_latency_ms: number;
}

export interface TransactionAnalysis {
  transaction_id: string;
  user_id: string;
  customer_name: string;
  location: string;
  previous_location?: string | null;
  merchant: string;
  payment_method: string;
  timestamp: string;
  scenario_tag: string;
  features: TransactionFeatures;
  risk_score: number;
  risk_percentage: number;
  risk_classification: RiskClassification;
  status: TransactionStatus;
  recommended_action: RecommendedAction;
  investigation_status: InvestigationStatus;
  investigation_note?: string | null;
  reviewed_at?: string | null;
  ml_latency_ms: number;
  total_latency_ms: number;
  top_shap_factors: ShapContribution[];
  all_shap_factors: ShapContribution[];
  ai_analyst: AIAnalystReport;
}

export interface RiskDistribution {
  low: number;
  medium: number;
  high: number;
}

export interface CategoryBreakdownItem {
  category: string;
  label: string;
  count: number;
  flagged_count: number;
  total_amount: number;
  avg_risk_pct: number;
}

export interface TrendPoint {
  transaction_id: string;
  time: string;
  risk_pct: number;
  amount: number;
  status: string;
  scenario_tag: string;
}

export interface DashboardSummary {
  total_transactions: number;
  fraudulent_transactions: number;
  blocked_count: number;
  challenge_count: number;
  verified_fraud_count: number;
  false_positive_count: number;
  flagged_transaction_value: number;
  avg_ml_latency_ms: number;
  risk_distribution: RiskDistribution;
  category_breakdown: CategoryBreakdownItem[];
  fraud_trend: TrendPoint[];
  recent_suspicious: TransactionAnalysis[];
}

export interface SettingsConfig {
  challenge_threshold: number;
  high_risk_threshold: number;
  auto_trigger_ai: boolean;
  model_name: string;
  gemini_model: string;
  gemini_enabled: boolean;
  roc_auc: number;
  precision: number;
  recall: number;
  f1_score: number;
  dataset_size: number;
  trained_at: string;
}

export interface SettingsUpdatePayload {
  challenge_threshold?: number;
  high_risk_threshold?: number;
  auto_trigger_ai?: boolean;
}

export interface HealthStatus {
  status: string;
  service: string;
  model_loaded: boolean;
  gemini_enabled: boolean;
}

export interface ModelMetrics {
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  avg_inference_latency_ms: number;
  total_scanned: number;
  total_flagged: number;
  dataset_size: number;
  fraud_rate: number;
  gemini_enabled: boolean;
  trained_at: string;
}
