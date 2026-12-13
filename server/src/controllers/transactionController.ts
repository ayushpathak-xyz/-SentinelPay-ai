import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { evaluateTransaction } from '../services/transactionService.js';

const evaluateSchema = z.object({
  accountId: z.string().uuid(),
  amount: z.number().positive(),
  merchant: z.string().min(1),
  category: z.string().min(1).default('General'),
  city: z.string().min(1),
  ipAddress: z.string().min(3).default('103.42.192.10'),
  deviceId: z.string().min(1),
  paymentMethod: z.enum(['UPI', 'CARD', 'NETBANKING']),
});

export async function evaluateTransactionHandler(req: Request, res: Response) {
  try {
    const parsed = evaluateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid transaction payload',
        details: parsed.error.flatten(),
      });
    }

    const transaction = await evaluateTransaction(parsed.data);
    return res.status(201).json(transaction);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to evaluate transaction';
    const status = message.includes('Account not found') ? 404 : 500;
    return res.status(status).json({ error: message });
  }
}

export async function getTransactionsHandler(req: Request, res: Response) {
  try {
    const { riskLevel, status, search, limit } = req.query;

    const where: Record<string, unknown> = {};

    if (typeof riskLevel === 'string' && ['LOW', 'MEDIUM', 'HIGH'].includes(riskLevel)) {
      where.riskLevel = riskLevel;
    }

    if (
      typeof status === 'string' &&
      ['APPROVED', 'OTP_CHALLENGE', 'BLOCKED'].includes(status)
    ) {
      where.status = status;
    }

    if (typeof search === 'string' && search.trim().length > 0) {
      const q = search.trim();
      where.OR = [
        { merchant: { contains: q, mode: 'insensitive' } },
        { city: { contains: q, mode: 'insensitive' } },
        { deviceId: { contains: q, mode: 'insensitive' } },
        { account: { holderName: { contains: q, mode: 'insensitive' } } },
        { account: { upiOrCardMask: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const take = Math.min(200, Math.max(1, Number(limit) || 80));

    const transactions = await prisma.transaction.findMany({
      where,
      include: {
        account: true,
        alert: true,
      },
      orderBy: { createdAt: 'desc' },
      take,
    });

    return res.json(transactions);
  } catch (err) {
    console.error('[getTransactionsHandler] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch transactions' });
  }
}
