import { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export async function getAccountsHandler(_req: Request, res: Response) {
  try {
    const accounts = await prisma.account.findMany({
      orderBy: { holderName: 'asc' },
    });
    return res.json(accounts);
  } catch (err) {
    console.error('[getAccountsHandler] Error:', err);
    return res.status(500).json({ error: 'Failed to fetch accounts' });
  }
}
