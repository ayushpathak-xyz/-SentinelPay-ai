import { Request, Response } from 'express';
import { z } from 'zod';
import {
  getSimulatorStatus,
  toggleSimulator,
  triggerAttack,
} from '../services/simulator.js';

const attackSchema = z.object({
  type: z.enum([
    'ACCOUNT_TAKEOVER',
    'IMPOSSIBLE_TRAVEL',
    'CARD_TESTING_VELOCITY',
    'MANUAL_CUSTOM',
  ]),
  payload: z
    .object({
      accountId: z.string().uuid(),
      amount: z.number().positive(),
      city: z.string().min(1),
      merchant: z.string().min(1),
      newDevice: z.boolean().optional(),
      paymentMethod: z.enum(['UPI', 'CARD', 'NETBANKING']).optional(),
    })
    .optional(),
});

export function getSimulatorStatusHandler(_req: Request, res: Response) {
  return res.json(getSimulatorStatus());
}

export function toggleSimulatorHandler(_req: Request, res: Response) {
  return res.json(toggleSimulator());
}

export async function triggerAttackHandler(req: Request, res: Response) {
  try {
    const parsed = attackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid attack request',
        details: parsed.error.flatten(),
      });
    }

    const result = await triggerAttack(parsed.data.type, parsed.data.payload);
    return res.status(201).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Attack simulation failed';
    return res.status(500).json({ error: message });
  }
}
