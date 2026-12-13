import type {
  AlertResult,
  ChatTurn,
  CopilotAnswer,
  Language,
  ScamCheckResult,
  CustomTransactionInput,
  ModelMetrics,
  SarUpdate,
  SimulationScenario,
  TransactionAnalysis,
} from './types';

const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000';

const API_KEY = (import.meta.env.VITE_API_KEY as string | undefined) || '';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(API_KEY ? { 'X-API-Key': API_KEY } : {}),
        ...(init?.headers ?? {}),
      },
      ...init,
    });
  } catch {
    throw new Error("Can't reach the SentinelPay server. Check that the backend is running.");
  }

  if (!response.ok) {
    const raw = await response.text().catch(() => '');
    let detail = '';
    try {
      const parsed = JSON.parse(raw) as { detail?: unknown };
      if (typeof parsed.detail === 'string') detail = parsed.detail;
      else if (Array.isArray(parsed.detail)) detail = 'Some of the details sent were not valid.';
    } catch {
      detail = raw.slice(0, 200);
    }
    throw new Error(detail || `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function fetchMetrics(): Promise<ModelMetrics> {
  return requestJson<ModelMetrics>('/api/metrics');
}

export function fetchSar(transactionId: string): Promise<SarUpdate> {
  return requestJson<SarUpdate>(`/api/analysis/${encodeURIComponent(transactionId)}/sar`);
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

export function checkScam(payload: {
  text?: string;
  image_base64?: string;
  image_mime?: 'image/jpeg' | 'image/png' | 'image/webp';
  language: Language;
}): Promise<ScamCheckResult> {
  return requestJson<ScamCheckResult>('/api/scam-check', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function writeCustomerAlert(payload: {
  status: string;
  amount: number;
  merchant: string;
  reasons: string[];
  language: Language;
}): Promise<AlertResult> {
  return requestJson<AlertResult>('/api/customer-alert', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function askCopilot(payload: {
  transaction: Record<string, unknown>;
  question: string;
  history: ChatTurn[];
  language: Language;
}): Promise<CopilotAnswer> {
  return requestJson<CopilotAnswer>('/api/copilot', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/** Shrink a screenshot in the browser so uploads stay small and fast. */
export async function imageToBase64(
  file: File,
): Promise<{ base64: string; mime: 'image/jpeg'; previewUrl: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot process images.');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  if (!blob) throw new Error('The image could not be prepared. Try a PNG or JPEG.');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The image could not be read.'));
    reader.readAsDataURL(blob);
  });
  return { base64: dataUrl.split(',')[1] ?? '', mime: 'image/jpeg', previewUrl: URL.createObjectURL(blob) };
}
