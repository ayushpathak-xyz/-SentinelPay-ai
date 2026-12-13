import {
  Account,
  AnalyticsSummary,
  AnalystStatus,
  AttackType,
  PaymentMethod,
  SimulatorStatus,
  Transaction,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function fetchTransactions(params?: {
  status?: string;
  riskLevel?: string;
  search?: string;
}): Promise<Transaction[]> {
  const query = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') query.set('status', params.status);
  if (params?.riskLevel) query.set('riskLevel', params.riskLevel);
  if (params?.search) query.set('search', params.search);
  const qs = query.toString();
  return request<Transaction[]>(`/transactions${qs ? `?${qs}` : ''}`);
}

export function fetchAccounts(): Promise<Account[]> {
  return request<Account[]>('/accounts');
}

export function fetchAnalyticsSummary(): Promise<AnalyticsSummary> {
  return request<AnalyticsSummary>('/analytics/summary');
}

export function fetchSimulatorStatus(): Promise<SimulatorStatus> {
  return request<SimulatorStatus>('/simulator/status');
}

export function toggleSimulator(): Promise<SimulatorStatus> {
  return request<SimulatorStatus>('/simulator/toggle', { method: 'POST' });
}

export function triggerAttack(
  type: AttackType,
  payload?: {
    accountId: string;
    amount: number;
    city: string;
    merchant: string;
    newDevice?: boolean;
    paymentMethod?: PaymentMethod;
  }
): Promise<{ type: AttackType; transactions: Transaction[] }> {
  return request('/simulator/attack', {
    method: 'POST',
    body: JSON.stringify({ type, payload }),
  });
}

export function resolveFraudAlert(
  alertId: string,
  analystStatus: Exclude<AnalystStatus, 'PENDING'>,
  notes?: string
) {
  return request(`/alerts/${alertId}/resolve`, {
    method: 'PATCH',
    body: JSON.stringify({ analystStatus, notes }),
  });
}
