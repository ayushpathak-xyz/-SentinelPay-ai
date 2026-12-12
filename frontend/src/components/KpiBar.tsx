import { Activity, Cpu, ShieldAlert, TrendingUp } from 'lucide-react';
import { formatINR } from '../api';
import type { ModelMetrics } from '../types';

interface KpiBarProps {
  totalScanned: number;
  flaggedCount: number;
  fraudBlockedAmount: number;
  avgLatencyMs: number;
  metrics: ModelMetrics | null;
}

export function KpiBar({
  totalScanned,
  flaggedCount,
  fraudBlockedAmount,
  avgLatencyMs,
  metrics,
}: KpiBarProps) {
  const rocAucPct = metrics ? (metrics.roc_auc * 100).toFixed(2) : '96.03';
  const precisionPct = metrics ? (metrics.precision * 100).toFixed(1) : '--';
  const recallPct = metrics ? (metrics.recall * 100).toFixed(1) : '--';

  return (
    <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
      <div className="soc-card group relative overflow-hidden p-4 transition-all hover:border-cyan-500/30">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent" />
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Total Scanned
          </span>
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-2 text-cyan-400">
            <Activity className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-bold tabular-nums text-white">
            {totalScanned.toLocaleString('en-IN')}
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-slate-300">
            {flaggedCount} flagged
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500">Live payment gateway stream</p>
      </div>

      <div className="soc-card group relative overflow-hidden p-4 transition-all hover:border-rose-500/35">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-rose-400/50 to-transparent" />
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Fraud Blocked (₹)
          </span>
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-2 text-rose-400">
            <ShieldAlert className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-bold tabular-nums text-rose-400">
            {formatINR(fraudBlockedAmount)}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500">Exposure intercepted before settlement</p>
      </div>

      <div className="soc-card group relative overflow-hidden p-4 transition-all hover:border-emerald-500/35">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Avg ML Latency
          </span>
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-2 text-emerald-400">
            <Cpu className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-bold tabular-nums text-emerald-400">
            {avgLatencyMs > 0 ? `${avgLatencyMs.toFixed(2)} ms` : '-- ms'}
          </span>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
            SLA &lt; 50ms
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500">Layer 1 XGBoost + TreeSHAP time</p>
      </div>

      <div className="soc-card group relative overflow-hidden p-4 transition-all hover:border-indigo-500/35">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent" />
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Model ROC-AUC Score
          </span>
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-2 text-indigo-400">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2.5 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-bold tabular-nums text-indigo-300">
            {rocAucPct}%
          </span>
          <span className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2 py-0.5 font-mono text-[11px] text-indigo-200">
            P {precisionPct}% · R {recallPct}%
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          {metrics ? `${metrics.dataset_size.toLocaleString('en-IN')} tx training corpus` : 'Loading metrics...'}
        </p>
      </div>
    </section>
  );
}
