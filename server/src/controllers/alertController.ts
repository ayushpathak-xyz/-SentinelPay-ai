import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { getIO } from '../socket.js';

const resolveSchema = z.object({
  analystStatus: z.enum(['CONFIRMED_FRAUD', 'FALSE_POSITIVE']),
  notes: z.string().max(500).optional(),
});

export async function getAlertsHandler(_req: Request, res: Response) {
  try {
    const alerts = await prisma.fraudAlert.findMany({
      include: {
        transaction: {
          include: {
            account: true,
          },
        },
      },
      orderBy: {
        transaction: {
          createdAt: 'desc',
        },
      },
    });
    return res.json(alerts);
  } catch (err) {
    console.error('[getAlertsHandler] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch fraud alerts' });
  }
}

export async function resolveAlertHandler(req: Request, res: Response) {
  try {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!id) {
      return res.status(400).json({ error: 'Alert ID is required' });
    }
    const parsed = resolveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid resolution payload',
        details: parsed.error.flatten(),
      });
    }

    const existing = await prisma.fraudAlert.findUnique({
      where: { id },
      include: { transaction: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Fraud alert not found' });
    }

    const { analystStatus, notes } = parsed.data;

    const result = await prisma.$transaction(async (tx) => {
      if (analystStatus === 'FALSE_POSITIVE') {
        await tx.transaction.update({
          where: { id: existing.transactionId },
          data: { status: 'APPROVED' },
        });
      }

      const alert = await tx.fraudAlert.update({
        where: { id },
        data: {
          analystStatus,
          notes: notes ?? existing.notes,
          resolvedAt: new Date(),
        },
      });

      const transaction = await tx.transaction.findUnique({
        where: { id: existing.transactionId },
        include: {
          account: true,
          alert: true,
        },
      });

      return { alert, transaction };
    });

    const io = getIO();
    if (io && result.transaction) {
      io.emit('alert:resolved', {
        alert: result.alert,
        transaction: result.transaction,
      });
    }

    return res.json(result);
  } catch (err) {
    console.error('[resolveAlertHandler] Error:', err);
    return res.status(500).json({ error: 'Failed to resolve fraud alert' });
  }
}
