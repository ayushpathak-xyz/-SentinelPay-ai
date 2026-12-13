import React from 'react';
import { Activity, AlertTriangle, Gauge, ShieldCheck } from 'lucide-react';
import { AnalyticsSummary } from '../types';

interface KpiBentoGridProps {
  summary: AnalyticsSummary | null;
}

function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export const KpiBentoGrid: React.FC<KpiBentoGridProps> = ({ summary }) => {
  const totalMonitored = summary?.totalMonitored ?? 0;
  const blockedSaved = summary?.blockedAmountSaved ?? 0;
  const activeAlerts = summary?.activeAlertsCount ?? 0;
  const avgLatency = summary?.avgLatencyMs ?? 12;

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total Monitored
          </span>
          <Activity className="h-4 w-4 text-sky-400" />
        </div>
        <div className="mt-2 font-mono text-2xl font-semibold text-slate-100">
          {totalMonitored.toLocaleString('en-IN')}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          UPI, Card &amp; NetBanking events scored
        </p>
      </div>

      <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Fraud Prevented
          </span>
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
        </div>
        <div className="mt-2 font-mono text-2xl font-semibold text-emerald-400">
          {formatInr(blockedSaved)}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Cumulative high-risk volume blocked
        </p>
      </div>

      <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active High-Risk Alerts
          </span>
          <AlertTriangle
            className={`h-4 w-4 ${
              activeAlerts > 0 ? 'text-red-400' : 'text-slate-500'
            }`}
          />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`font-mono text-2xl font-semibold ${
              activeAlerts > 0 ? 'text-red-400' : 'text-slate-100'
            }`}
          >
            {activeAlerts}
          </span>
          <span className="font-mono text-[11px] uppercase text-slate-500">
            PENDING TRIAGE
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Awaiting SOC analyst resolution
        </p>
      </div>

      <div className="rounded-xl border border-[#1F2937] bg-[#111827] p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Engine Latency
          </span>
          <Gauge className="h-4 w-4 text-amber-400" />
        </div>
        <div className="mt-2 font-mono text-2xl font-semibold text-slate-100">
          ~{avgLatency}ms
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Real-time hybrid rule evaluation
        </p>
      </div>
    </section>
  );
};
