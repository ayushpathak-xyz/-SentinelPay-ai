import { Account } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type TxnStatus = 'APPROVED' | 'OTP_CHALLENGE' | 'BLOCKED';
export type RuleCode =
  | 'VELOCITY_SPIKE'
  | 'AMOUNT_ANOMALY'
  | 'GEO_MISMATCH'
  | 'NEW_DEVICE';

export interface EvaluateInput {
  account: Account;
  amount: number;
  merchant: string;
  category: string;
  city: string;
  ipAddress: string;
  deviceId: string;
  paymentMethod: PaymentMethod;
}

export interface FraudEvaluationResult {
  riskScore: number;
  riskLevel: RiskLevel;
  status: TxnStatus;
  aiExplanation: string;
  triggeredRules: RuleCode[];
  latencyMs: number;
}

function formatInr(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`;
}

/**
 * Deterministic + statistical anomaly scoring engine.
 * Evaluates velocity, amount deviation, impossible travel (geo-mismatch), and device fingerprint.
 */
export async function evaluateRisk(input: EvaluateInput): Promise<FraudEvaluationResult> {
  const startTime = performance.now();
  const { account, amount, city, deviceId, paymentMethod } = input;

  let rawScore = 0;
  const triggeredRules: RuleCode[] = [];
  const reasons: string[] = [];

  const now = new Date();
  const twoMinutesAgo = new Date(now.getTime() - 2 * 60 * 1000);
  const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);

  // Run velocity and recent-geo queries in parallel for low latency
  const [recentVelocityCount, recentTxn] = await Promise.all([
    prisma.transaction.count({
      where: {
        accountId: account.id,
        createdAt: { gte: twoMinutesAgo },
      },
    }),
    prisma.transaction.findFirst({
      where: {
        accountId: account.id,
        createdAt: { gte: thirtyMinutesAgo },
      },
      orderBy: { createdAt: 'desc' },
      select: { city: true },
    }),
  ]);

  // 1. Velocity Rule (VELOCITY_SPIKE): >2 txns in last 2 minutes -> +35
  if (recentVelocityCount > 2) {
    rawScore += 35;
    triggeredRules.push('VELOCITY_SPIKE');
    reasons.push(`velocity spike (${recentVelocityCount + 1} txns in 2m)`);
  }

  // 2. Amount Deviation (AMOUNT_ANOMALY): >8x baseline -> +45, >4x baseline -> +30
  const baseline = Math.max(account.avgTxnAmount, 1);
  const ratio = amount / baseline;
  if (ratio > 8) {
    rawScore += 45;
    triggeredRules.push('AMOUNT_ANOMALY');
    reasons.push(`Amount ${formatInr(amount)} is ${ratio.toFixed(1)}x user baseline`);
  } else if (ratio > 4) {
    rawScore += 30;
    triggeredRules.push('AMOUNT_ANOMALY');
    reasons.push(`Amount ${formatInr(amount)} is ${ratio.toFixed(1)}x user baseline`);
  }

  // 3. Impossible Travel / Geo-Mismatch (GEO_MISMATCH): city differs from last 30m txn -> +35
  if (recentTxn && recentTxn.city.toLowerCase() !== city.toLowerCase()) {
    rawScore += 35;
    triggeredRules.push('GEO_MISMATCH');
    reasons.push(`geo-mismatch (${recentTxn.city} → ${city})`);
  }

  // 4. Unrecognized Device (NEW_DEVICE): deviceId !== account.deviceFingerprint -> +25
  if (deviceId !== account.deviceFingerprint) {
    rawScore += 25;
    triggeredRules.push('NEW_DEVICE');
    reasons.push('unrecognized device');
  }

  // Subtle baseline score (5-18) when no rules fire so normal traffic has realistic variance
  if (triggeredRules.length === 0) {
    rawScore = Math.min(18, Math.max(5, Math.round(6 + ratio * 6)));
  }

  // Clamp riskScore between 0 and 100
  const riskScore = Math.max(0, Math.min(100, rawScore));

  // Decision Thresholds
  let riskLevel: RiskLevel;
  let status: TxnStatus;
  let actionLabel: string;

  if (riskScore < 35) {
    riskLevel = 'LOW';
    status = 'APPROVED';
    actionLabel = 'Approved';
  } else if (riskScore < 70) {
    riskLevel = 'MEDIUM';
    status = 'OTP_CHALLENGE';
    actionLabel = 'OTP Challenge';
  } else {
    riskLevel = 'HIGH';
    status = 'BLOCKED';
    actionLabel = 'Blocked';
  }

  // Build concise, human-readable Explainable AI summary
  let aiExplanation: string;
  if (reasons.length === 0) {
    aiExplanation = `${actionLabel} (${riskScore}/100): Normal ${paymentMethod} spend matching user's ${account.city} baseline and trusted device.`;
  } else {
    const formattedReasons = reasons.map((r, idx) =>
      idx === 0 ? r.charAt(0).toUpperCase() + r.slice(1) : r
    );
    aiExplanation = `${actionLabel} (${riskScore}/100): ${formattedReasons.join(' + ')}.`;
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - startTime));

  return {
    riskScore,
    riskLevel,
    status,
    aiExplanation,
    triggeredRules,
    latencyMs,
  };
}
