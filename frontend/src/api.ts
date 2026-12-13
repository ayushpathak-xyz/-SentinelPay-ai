import type {
  CustomTransactionInput,
  DashboardSummary,
  HealthStatus,
  InvestigationStatus,
  ModelMetrics,
  SettingsConfig,
  SettingsUpdatePayload,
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

export function fetchHealth(): Promise<HealthStatus> {
  return requestJson<HealthStatus>('/api/health');
}

export function fetchMetrics(): Promise<ModelMetrics> {
  return requestJson<ModelMetrics>('/api/metrics');
}

export function fetchDashboard(): Promise<DashboardSummary> {
  return requestJson<DashboardSummary>('/api/dashboard');
}

export function fetchTransactions(params?: {
  search?: string;
  prediction?: string;
  investigation_status?: string;
}): Promise<TransactionAnalysis[]> {
  const sp = new URLSearchParams();
  if (params?.search) sp.set('search', params.search);
  if (params?.prediction && params.prediction !== 'ALL') {
    sp.set('prediction', params.prediction);
  }
  if (params?.investigation_status && params.investigation_status !== 'ALL') {
    sp.set('investigation_status', params.investigation_status);
  }
  const qs = sp.toString();
  return requestJson<TransactionAnalysis[]>(`/api/transactions${qs ? `?${qs}` : ''}`);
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

export function updateInvestigationStatus(
  transactionId: string,
  investigation_status: InvestigationStatus,
  investigation_note?: string,
): Promise<TransactionAnalysis> {
  return requestJson<TransactionAnalysis>(
    `/api/transactions/${encodeURIComponent(transactionId)}/investigation`,
    {
      method: 'PATCH',
      body: JSON.stringify({ investigation_status, investigation_note }),
    },
  );
}

export function resetSessionTransactions(): Promise<{ status: string }> {
  return requestJson<{ status: string }>('/api/transactions/reset', {
    method: 'POST',
  });
}

export function fetchSettings(): Promise<SettingsConfig> {
  return requestJson<SettingsConfig>('/api/settings');
}

export function updateSettings(payload: SettingsUpdatePayload): Promise<SettingsConfig> {
  return requestJson<SettingsConfig>('/api/settings', {
    method: 'PATCH',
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

export function formatDateTime(isoTimestamp: string): string {
  try {
    return new Date(isoTimestamp).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return isoTimestamp;
  }
}

export function getInitials(name?: string): string {
  if (!name) return 'FS';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatInvestigationLabel(status: InvestigationStatus): string {
  switch (status) {
    case 'UNREVIEWED':
      return 'Unreviewed';
    case 'UNDER_REVIEW':
      return 'Under Review';
    case 'VERIFIED_FRAUD':
      return 'Verified Fraud';
    case 'FALSE_POSITIVE':
      return 'False Positive';
  }
}
