export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type TxnStatus = 'APPROVED' | 'OTP_CHALLENGE' | 'BLOCKED';
export type AnalystStatus = 'PENDING' | 'CONFIRMED_FRAUD' | 'FALSE_POSITIVE';
export type AttackType =
  | 'ACCOUNT_TAKEOVER'
  | 'IMPOSSIBLE_TRAVEL'
  | 'CARD_TESTING_VELOCITY'
  | 'MANUAL_CUSTOM';

export interface Account {
  id: string;
  holderName: string;
  upiOrCardMask: string;
  city: string;
  avgTxnAmount: number;
  deviceFingerprint: string;
  createdAt: string;
}

export interface FraudAlert {
  id: string;
  transactionId: string;
  analystStatus: AnalystStatus;
  notes?: string | null;
  resolvedAt?: string | null;
}

export interface Transaction {
  id: string;
  accountId: string;
  account: Account;
  amount: number;
  merchant: string;
  category: string;
  city: string;
  ipAddress: string;
  deviceId: string;
  paymentMethod: PaymentMethod;
  riskScore: number;
  riskLevel: RiskLevel;
  status: TxnStatus;
  aiExplanation: string;
  triggeredRules: string[];
  createdAt: string;
  alert?: FraudAlert | null;
}

export interface AnalyticsSummary {
  totalMonitored: number;
  blockedAmountSaved: number;
  activeAlertsCount: number;
  avgLatencyMs: number;
  riskDistribution: Array<{ level: string; count: number }>;
  timeSeriesVolume: Array<{
    label: string;
    approved: number;
    blocked: number;
    challenged: number;
  }>;
  attackVectorBreakdown: Array<{
    vector: string;
    label: string;
    count: number;
  }>;
}

export interface SimulatorStatus {
  running: boolean;
  intervalMs: number;
}
