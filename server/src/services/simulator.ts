import { prisma } from '../lib/prisma.js';
import { PaymentMethod } from './fraudEngine.js';
import { evaluateTransaction } from './transactionService.js';

export type AttackType =
  | 'ACCOUNT_TAKEOVER'
  | 'IMPOSSIBLE_TRAVEL'
  | 'CARD_TESTING_VELOCITY'
  | 'MANUAL_CUSTOM';

export interface CustomAttackPayload {
  accountId: string;
  amount: number;
  city: string;
  merchant: string;
  newDevice?: boolean;
  paymentMethod?: PaymentMethod;
}

const NORMAL_MERCHANTS: Array<{
  merchant: string;
  category: string;
  methods: PaymentMethod[];
  minFactor: number;
  maxFactor: number;
}> = [
  { merchant: 'Zomato', category: 'Food & Dining', methods: ['UPI'], minFactor: 0.25, maxFactor: 0.7 },
  { merchant: 'Swiggy', category: 'Food & Dining', methods: ['UPI', 'CARD'], minFactor: 0.2, maxFactor: 0.75 },
  { merchant: 'IRCTC', category: 'Travel', methods: ['UPI', 'NETBANKING', 'CARD'], minFactor: 0.5, maxFactor: 1.4 },
  { merchant: 'Blinkit', category: 'Groceries', methods: ['UPI'], minFactor: 0.2, maxFactor: 0.6 },
  { merchant: 'Amazon India', category: 'E-Commerce', methods: ['UPI', 'CARD'], minFactor: 0.4, maxFactor: 1.5 },
  { merchant: 'Shell Fuel', category: 'Fuel & Auto', methods: ['CARD', 'UPI'], minFactor: 0.35, maxFactor: 1.1 },
];

const CITY_IP_PREFIX: Record<string, string> = {
  Bhopal: '103.42.192',
  Raipur: '49.36.118',
  Mumbai: '157.48.22',
  Bengaluru: '106.51.74',
  Delhi: '122.161.48',
  London: '185.220.101',
  Dubai: '94.200.14',
  Singapore: '118.200.44',
};

function randomIpForCity(city: string): string {
  const prefix = CITY_IP_PREFIX[city] ?? '103.88.14';
  const lastOctet = Math.floor(Math.random() * 200) + 10;
  return `${prefix}.${lastOctet}`;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

let simulatorTimer: NodeJS.Timeout | null = null;
let isRunning = false;

export function getSimulatorStatus() {
  return { running: isRunning, intervalMs: 1800 };
}

async function emitNormalTransaction() {
  try {
    const accounts = await prisma.account.findMany();
    if (accounts.length === 0) return;

    const account = pickRandom(accounts);
    const tpl = pickRandom(NORMAL_MERCHANTS);
    const factor = tpl.minFactor + Math.random() * (tpl.maxFactor - tpl.minFactor);
    const amount = Math.max(120, Math.round((account.avgTxnAmount * factor) / 10) * 10);

    await evaluateTransaction({
      accountId: account.id,
      amount,
      merchant: tpl.merchant,
      category: tpl.category,
      city: account.city,
      ipAddress: randomIpForCity(account.city),
      deviceId: account.deviceFingerprint,
      paymentMethod: pickRandom(tpl.methods),
    });
  } catch (err) {
    console.error('[Simulator] Error generating live transaction:', err);
  }
}

export function toggleSimulator(): { running: boolean; intervalMs: number } {
  if (isRunning && simulatorTimer) {
    clearInterval(simulatorTimer);
    simulatorTimer = null;
    isRunning = false;
  } else {
    isRunning = true;
    // Fire one immediately so the user sees instant feedback
    void emitNormalTransaction();
    simulatorTimer = setInterval(() => {
      void emitNormalTransaction();
    }, 1800);
  }
  return getSimulatorStatus();
}

export async function triggerAttack(type: AttackType, payload?: CustomAttackPayload) {
  const accounts = await prisma.account.findMany();
  if (accounts.length === 0) {
    throw new Error('No seeded accounts available in database');
  }

  if (type === 'ACCOUNT_TAKEOVER') {
    const target = pickRandom(accounts);
    const txn = await evaluateTransaction({
      accountId: target.id,
      amount: 92000,
      merchant: 'Apple Store India',
      category: 'Electronics',
      city: 'London',
      ipAddress: '185.220.101.44',
      deviceId: 'DEV-UNKNOWN-99',
      paymentMethod: 'CARD',
    });
    return { type, transactions: [txn] };
  }

  if (type === 'IMPOSSIBLE_TRAVEL') {
    const target = pickRandom(accounts);
    // Ensure a baseline transaction in the user's home city right now
    const baselineTxn = await evaluateTransaction({
      accountId: target.id,
      amount: Math.round(target.avgTxnAmount * 0.6),
      merchant: 'Zomato',
      category: 'Food & Dining',
      city: target.city,
      ipAddress: randomIpForCity(target.city),
      deviceId: target.deviceFingerprint,
      paymentMethod: 'UPI',
    });

    const foreignCity = Math.random() > 0.5 ? 'London' : 'Dubai';
    const travelTxn = await evaluateTransaction({
      accountId: target.id,
      amount: Math.max(48000, Math.round(target.avgTxnAmount * 9.2)),
      merchant: foreignCity === 'London' ? 'Harrods London' : 'Dubai Duty Free',
      category: 'Luxury Retail',
      city: foreignCity,
      ipAddress: randomIpForCity(foreignCity),
      deviceId: target.deviceFingerprint,
      paymentMethod: 'CARD',
    });

    return { type, transactions: [baselineTxn, travelTxn] };
  }

  if (type === 'CARD_TESTING_VELOCITY') {
    const target = pickRandom(accounts);
    const merchants = ['Steam Games', 'Google Play', 'Spotify India', 'Netflix'];
    const results = [];

    for (let i = 0; i < 4; i++) {
      const amount = i === 3 ? Math.round(target.avgTxnAmount * 5.2) : 199 + i * 50;
      const txn = await evaluateTransaction({
        accountId: target.id,
        amount,
        merchant: merchants[i % merchants.length],
        category: 'Digital Goods',
        city: target.city,
        ipAddress: randomIpForCity(target.city),
        deviceId: i === 3 ? 'DEV-UNKNOWN-99' : target.deviceFingerprint,
        paymentMethod: 'CARD',
      });
      results.push(txn);
      if (i < 3) {
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
    }

    return { type, transactions: results };
  }

  if (type === 'MANUAL_CUSTOM') {
    if (!payload) {
      throw new Error('Payload is required for MANUAL_CUSTOM attack');
    }
    const account = await prisma.account.findUnique({
      where: { id: payload.accountId },
    });
    if (!account) {
      throw new Error(`Account not found: ${payload.accountId}`);
    }

    const txn = await evaluateTransaction({
      accountId: account.id,
      amount: payload.amount,
      merchant: payload.merchant,
      category: 'Custom Evaluation',
      city: payload.city,
      ipAddress: randomIpForCity(payload.city),
      deviceId: payload.newDevice ? 'DEV-UNKNOWN-99' : account.deviceFingerprint,
      paymentMethod: payload.paymentMethod ?? 'UPI',
    });

    return { type, transactions: [txn] };
  }

  throw new Error(`Unsupported attack type: ${type}`);
}
