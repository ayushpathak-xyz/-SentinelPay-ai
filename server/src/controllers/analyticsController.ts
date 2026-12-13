import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { getAverageLatencyMs } from '../services/transactionService.js';

export async function getAnalyticsSummaryHandler(_req: Request, res: Response) {
  try {
    const [transactions, activeAlertsCount] = await Promise.all([
      prisma.transaction.findMany({
        orderBy: { createdAt: 'asc' },
        select: {
          amount: true,
          riskLevel: true,
          status: true,
          triggeredRules: true,
          createdAt: true,
        },
      }),
      prisma.fraudAlert.count({
        where: { analystStatus: 'PENDING' },
      }),
    ]);

    const totalMonitored = transactions.length;

    let blockedAmountSaved = 0;
    const riskDistMap: Record<string, number> = { LOW: 0, MEDIUM: 0, HIGH: 0 };
    const vectorCountMap: Record<string, number> = {
      GEO_MISMATCH: 0,
      VELOCITY_SPIKE: 0,
      AMOUNT_ANOMALY: 0,
      NEW_DEVICE: 0,
    };

    // Bucket transactions into 8 chronological intervals for the AreaChart
    const bucketMap = new Map<
      string,
      { label: string; approved: number; blocked: number; challenged: number }
    >();

    for (const txn of transactions) {
      if (txn.status === 'BLOCKED') {
        blockedAmountSaved += txn.amount;
      }

      if (txn.riskLevel in riskDistMap) {
        riskDistMap[txn.riskLevel] += 1;
      }

      for (const rule of txn.triggeredRules) {
        if (rule in vectorCountMap) {
          vectorCountMap[rule] += 1;
        }
      }

      // 15-minute bucket label (HH:MM)
      const d = new Date(txn.createdAt);
      const mins = Math.floor(d.getMinutes() / 15) * 15;
      const label = `${String(d.getHours()).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;

      if (!bucketMap.has(label)) {
        bucketMap.set(label, { label, approved: 0, blocked: 0, challenged: 0 });
      }
      const bucket = bucketMap.get(label)!;
      if (txn.status === 'APPROVED') bucket.approved += 1;
      else if (txn.status === 'BLOCKED') bucket.blocked += 1;
      else bucket.challenged += 1;
    }

    const riskDistribution = [
      { level: 'LOW', count: riskDistMap.LOW },
      { level: 'MEDIUM', count: riskDistMap.MEDIUM },
      { level: 'HIGH', count: riskDistMap.HIGH },
    ];

    const timeSeriesVolume = Array.from(bucketMap.values()).slice(-12);

    const attackVectorBreakdown = [
      { vector: 'GEO_MISMATCH', label: 'Geo Mismatch', count: vectorCountMap.GEO_MISMATCH },
      { vector: 'VELOCITY_SPIKE', label: 'Velocity Spike', count: vectorCountMap.VELOCITY_SPIKE },
      { vector: 'AMOUNT_ANOMALY', label: 'Amount Anomaly', count: vectorCountMap.AMOUNT_ANOMALY },
      { vector: 'NEW_DEVICE', label: 'New Device', count: vectorCountMap.NEW_DEVICE },
    ];

    return res.json({
      totalMonitored,
      blockedAmountSaved: Math.round(blockedAmountSaved),
      activeAlertsCount,
      avgLatencyMs: getAverageLatencyMs(),
      riskDistribution,
      timeSeriesVolume,
      attackVectorBreakdown,
    });
  } catch (err) {
    console.error('[getAnalyticsSummaryHandler] Error:', err);
    return res.status(500).json({ error: 'Failed to compute analytics summary' });
  }
}
