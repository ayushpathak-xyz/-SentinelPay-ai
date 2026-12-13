export type TransactionStatus = 'APPROVED' | '2FA REQUIRED' | 'BLOCKED';
export type RecommendedAction = 'APPROVE' | 'CHALLENGE_2FA' | 'FREEZE_ACCOUNT';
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
  source: 'gemini-2.5-flash' | 'rule-based-fallback' | 'skipped' | 'pending';
  summary: string;
  recommended_action: RecommendedAction;
  analyst_latency_ms: number;
}

export interface TransactionAnalysis {
  transaction_id: string;
  user_id: string;
  customer_name?: string;
  location: string;
  previous_location?: string | null;
  merchant: string;
  payment_method: string;
  timestamp: string;
  scenario_tag: string;
  features: TransactionFeatures;
  risk_score: number;
  risk_percentage: number;
  status: TransactionStatus;
  recommended_action: RecommendedAction;
  ml_latency_ms: number;
  total_latency_ms: number;
  top_shap_factors: ShapContribution[];
  ai_analyst: AIAnalystReport;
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
  pr_auc: number;
  data_source: string;
}

export interface SarUpdate {
  transaction_id: string;
  ready: boolean;
  status?: TransactionStatus | null;
  recommended_action?: RecommendedAction | null;
  ai_analyst?: AIAnalystReport | null;
}

export type Language = 'en' | 'hi' | 'bn' | 'ta' | 'te' | 'mr' | 'gu';

export interface ScamCheckResult {
  verdict: 'SCAM' | 'SUSPICIOUS' | 'LIKELY_SAFE';
  confidence: number;
  scam_type: string;
  red_flags: string[];
  what_to_do: string[];
  explanation: string;
  source: 'gemini-2.5-flash' | 'rule-based-fallback';
  language: Language;
  analyzed_image: boolean;
}

export interface AlertResult {
  language: Language;
  message: string;
  source: 'gemini-2.5-flash' | 'template';
}

export interface ChatTurn {
  role: 'analyst' | 'copilot';
  text: string;
}

export interface CopilotAnswer {
  answer: string;
  source: 'gemini-2.5-flash' | 'rule-based-fallback';
}
