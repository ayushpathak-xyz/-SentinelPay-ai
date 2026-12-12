import type {
  CustomTransactionInput,
  ModelMetrics,
  SimulationScenario,
  TransactionAnalysis,
} from './types';

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => response.statusText);
    throw new Error(`API error (${response.status}): ${detail}`);
  }
  return response.json() as Promise<T>;
}

export function fetchMetrics(): Promise<ModelMetrics> {
  return requestJson<ModelMetrics>('/api/metrics');
}

export function simulateScenario(scenario: SimulationScenario): Promise<TransactionAnalysis> {
  return requestJson<TransactionAnalysis>(`/api/simulate/${scenario}`, {
    method: 'POST',
  });
}

export function analyzeCustomTransaction(
  payload: CustomTransactionInput,
): Promise<TransactionAnalysis> {
  return requestJson<TransactionAnalysis>('/api/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount < 1000 ? 2 : 0,
  }).format(amount);
}

export function formatShortTime(isoTimestamp: string): string {
  try {
    return new Date(isoTimestamp).toLocaleTimeString('en-IN', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '--:--:--';
  }
}

export function getInitials(name?: string): string {
  if (!name) return 'SP';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
