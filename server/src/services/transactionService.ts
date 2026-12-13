import { prisma } from '../lib/prisma.js';
import { getIO } from '../socket.js';
import { evaluateRisk, PaymentMethod } from './fraudEngine.js';

export interface CreateTransactionInput {
  accountId: string;
  amount: number;
  merchant: string;
  category: string;
  city: string;
  ipAddress: string;
  deviceId: string;
  paymentMethod: PaymentMethod;
}

const recentLatenciesMs: number[] = [11, 13, 12, 10, 14, 12];

export function getAverageLatencyMs(): number {
  if (recentLatenciesMs.length === 0) return 12;
  const sum = recentLatenciesMs.reduce((acc, v) => acc + v, 0);
  return Math.round(sum / recentLatenciesMs.length);
}

/**
 * Evaluates an incoming transaction through the fraud engine, persists it
 * (and creates a FraudAlert if BLOCKED), and emits `txn:new` over Socket.io.
 */
export async function evaluateTransaction(input: CreateTransactionInput) {
  const account = await prisma.account.findUnique({
    where: { id: input.accountId },
  });

  if (!account) {
    throw new Error(`Account not found: ${input.accountId}`);
  }

  const evaluation = await evaluateRisk({
    account,
    amount: input.amount,
    merchant: input.merchant,
    category: input.category,
    city: input.city,
    ipAddress: input.ipAddress,
    deviceId: input.deviceId,
    paymentMethod: input.paymentMethod,
  });

  recentLatenciesMs.push(evaluation.latencyMs);
  if (recentLatenciesMs.length > 50) {
    recentLatenciesMs.shift();
  }

  const savedTransaction = await prisma.transaction.create({
    data: {
      accountId: account.id,
      amount: input.amount,
      merchant: input.merchant,
      category: input.category,
      city: input.city,
      ipAddress: input.ipAddress,
      deviceId: input.deviceId,
      paymentMethod: input.paymentMethod,
      riskScore: evaluation.riskScore,
      riskLevel: evaluation.riskLevel,
      status: evaluation.status,
      aiExplanation: evaluation.aiExplanation,
      triggeredRules: evaluation.triggeredRules,
      alert:
        evaluation.status === 'BLOCKED'
          ? {
              create: {
                analystStatus: 'PENDING',
              },
            }
          : undefined,
    },
    include: {
      account: true,
      alert: true,
    },
  });

  const io = getIO();
  if (io) {
    io.emit('txn:new', {
      ...savedTransaction,
      latencyMs: evaluation.latencyMs,
    });
  }

  return savedTransaction;
}
