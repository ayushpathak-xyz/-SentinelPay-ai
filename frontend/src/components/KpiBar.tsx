import { formatINR } from '../api';
import type { ModelMetrics } from '../types';

interface KpiBarProps {
  totalScanned: number;
  flaggedCount: number;
  fraudBlockedAmount: number;
  avgLatencyMs: number;
  metrics: ModelMetrics | null;
}

function Stat({
  label,
  value,
  hint,
  tone = 'text-white',
}: {
  label: string;
  value: string;
  hint: string;
  tone?: string;
}) {
  return (
    <div className="soc-card p-4">
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`num mt-1.5 text-[1.75rem] font-semibold leading-none ${tone}`}>{value}</p>
      <p className="mt-2 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

export function KpiBar({
  totalScanned,
  flaggedCount,
  fraudBlockedAmount,
  avgLatencyMs,
  metrics,
}: KpiBarProps) {
  const flagRate = totalScanned > 0 ? Math.round((flaggedCount / totalScanned) * 100) : 0;

  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Key figures">
      <Stat
        label="Payments scanned"
        value={totalScanned.toLocaleString('en-IN')}
        hint={`${flaggedCount} flagged (${flagRate}%)`}
      />
      <Stat
        label="Value held back"
        value={formatINR(fraudBlockedAmount)}
        hint="Flagged or blocked this session"
        tone="text-rose-300"
      />
      <Stat
        label="Scoring time"
        value={avgLatencyMs > 0 ? `${avgLatencyMs.toFixed(1)} ms` : '–'}
        hint="Average model + SHAP, per payment"
        tone="text-cyan-300"
      />
      <Stat
        label="Model quality"
        value={metrics ? `${(metrics.pr_auc * 100).toFixed(0)}%` : '–'}
        hint={
          metrics
            ? `PR-AUC · ROC-AUC ${(metrics.roc_auc * 100).toFixed(0)}% · ${metrics.data_source} data`
            : 'Waiting for backend'
        }
      />
    </section>
  );
}
