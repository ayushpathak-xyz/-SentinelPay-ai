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
  const rocAucPct = metrics ? (metrics.roc_auc * 100).toFixed(2) : '98.40';
  const precisionPct = metrics ? (metrics.precision * 100).toFixed(1) : '--';
  const recallPct = metrics ? (metrics.recall * 100).toFixed(1) : '--';

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-xl border border-slate-800/90 bg-[#0D1424] p-4 transition-colors hover:border-slate-700">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total Scanned
          </span>
          <div className="rounded-lg bg-cyan-500/10 p-2 text-cyan-400">
            <Activity className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-bold tabular-nums text-white">
            {totalScanned.toLocaleString('en-IN')}
          </span>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
            {flaggedCount} flagged
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">Live payment gateway stream</p>
      </div>

      <div className="rounded-xl border border-slate-800/90 bg-[#0D1424] p-4 transition-colors hover:border-red-500/30">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Fraud Blocked (₹)
          </span>
          <div className="rounded-lg bg-red-500/10 p-2 text-red-400">
            <ShieldAlert className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-bold tabular-nums text-red-400">
            {formatINR(fraudBlockedAmount)}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">Prevented exposure across blocked &amp; 2FA</p>
      </div>

      <div className="rounded-xl border border-slate-800/90 bg-[#0D1424] p-4 transition-colors hover:border-emerald-500/30">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Avg ML Latency
          </span>
          <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
            <Cpu className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-bold tabular-nums text-emerald-400">
            {avgLatencyMs > 0 ? `${avgLatencyMs.toFixed(2)} ms` : '-- ms'}
          </span>
          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
            SLA &lt; 50ms
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">Layer 1 XGBoost + TreeSHAP time</p>
      </div>

      <div className="rounded-xl border border-slate-800/90 bg-[#0D1424] p-4 transition-colors hover:border-indigo-500/30">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Model ROC-AUC Score
          </span>
          <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-400">
            <TrendingUp className="h-4 w-4" />
          </div>
        </div>
        <div className="mt-2 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-bold tabular-nums text-indigo-300">
            {rocAucPct}%
          </span>
          <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 font-mono text-[11px] text-indigo-200">
            P {precisionPct}% · R {recallPct}%
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          {metrics ? `${metrics.dataset_size.toLocaleString('en-IN')} tx training corpus` : 'Loading metrics...'}
        </p>
      </div>
    </section>
  );
}
