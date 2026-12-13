import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Cpu,
  IndianRupee,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR, formatShortTime } from '../../api';
import type { DashboardSummary, ModelMetrics, TransactionAnalysis } from '../../types';
import { InvestigationBadge, PredictionBadge, RiskScorePill } from '../ui/Badges';

interface OverviewViewProps {
  dashboard: DashboardSummary | null;
  metrics: ModelMetrics | null;
  loading: boolean;
  error: string | null;
  isSeeding: boolean;
  onRetry: () => void;
  onRunSampleBatch: () => void;
  onInspectTransaction: (tx: TransactionAnalysis) => void;
  onNavigateTransactions: () => void;
}

export function OverviewView({
  dashboard,
  metrics,
  loading,
  error,
  isSeeding,
  onRetry,
  onRunSampleBatch,
  onInspectTransaction,
  onNavigateTransactions,
}: OverviewViewProps) {
  if (loading && !dashboard) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="fs-card h-32 animate-pulse bg-[#0F1623]/70 p-5"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="fs-card h-72 animate-pulse lg:col-span-2" />
          <div className="fs-card h-72 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="fs-card flex flex-col items-center justify-center p-10 text-center">
        <AlertTriangle className="h-10 w-10 text-red-400" />
        <h2 className="mt-3 text-base font-semibold text-white">
          Unable to load dashboard telemetry
        </h2>
        <p className="mt-1 max-w-md text-xs text-slate-400">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Connection
        </button>
      </div>
    );
  }

  const totalTx = dashboard?.total_transactions ?? 0;
  const flaggedTx = dashboard?.fraudulent_transactions ?? 0;
  const flaggedValue = dashboard?.flagged_transaction_value ?? 0;
  const avgLatency = dashboard?.avg_ml_latency_ms ?? 0;

  const distributionData = [
    {
      name: 'Low (<35%)',
      count: dashboard?.risk_distribution.low ?? 0,
      fill: '#10b981',
    },
    {
      name: 'Medium (35-64%)',
      count: dashboard?.risk_distribution.medium ?? 0,
      fill: '#f59e0b',
    },
    {
      name: 'High (≥65%)',
      count: dashboard?.risk_distribution.high ?? 0,
      fill: '#ef4444',
    },
  ];

  const trendData = dashboard?.fraud_trend ?? [];
  const categories = dashboard?.category_breakdown ?? [];
  const suspicious = dashboard?.recent_suspicious ?? [];

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="fs-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Total Transactions
            </span>
            <div className="rounded-lg bg-blue-500/10 p-2 text-blue-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-2xl font-bold tabular-nums text-white">
            {totalTx.toLocaleString('en-IN')}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Real-time events scored by XGBoost
          </div>
        </div>

        <div className="fs-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Fraudulent Transactions
            </span>
            <div className="rounded-lg bg-red-500/10 p-2 text-red-400">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-red-400">
              {flaggedTx.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-slate-400">
              ({dashboard?.verified_fraud_count ?? 0} verified)
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {dashboard?.blocked_count ?? 0} blocked · {dashboard?.challenge_count ?? 0} 2FA
          </div>
        </div>

        <div className="fs-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Flagged Transaction Value
            </span>
            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-400">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 font-mono text-2xl font-bold tabular-nums text-white">
            {formatINR(flaggedValue)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Exposure intercepted prior to settlement
          </div>
        </div>

        <div className="fs-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">
              Model Latency &amp; AUC
            </span>
            <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
              <Cpu className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-bold tabular-nums text-emerald-400">
              {avgLatency > 0 ? `${avgLatency.toFixed(2)} ms` : '-- ms'}
            </span>
            <span className="font-mono text-xs text-blue-400">
              {metrics ? `${(metrics.roc_auc * 100).toFixed(2)}% AUC` : ''}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Sub-50ms Layer 1 inference SLA
          </div>
        </div>
      </section>

      {/* Empty State CTA when no transactions scored yet */}
      {totalTx === 0 ? (
        <section className="fs-card flex flex-col items-center justify-center p-12 text-center">
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-3.5 text-blue-400">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-white">
            No live transactions scored in this session yet
          </h2>
          <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-slate-400">
            All dashboard KPIs, risk distributions, and fraud trends reflect live API inference
            results. Run a real 6-transaction baseline and threat sample batch or open Attack
            Simulator to populate telemetry.
          </p>
          <button
            type="button"
            onClick={onRunSampleBatch}
            disabled={isSeeding}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {isSeeding ? 'Scoring Live Transactions...' : 'Generate Sample Traffic Batch (6 Tx)'}
          </button>
        </section>
      ) : (
        <>
          {/* Trend Visualization + Risk Distribution */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="fs-card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Fraud Risk Trend Visualization
                  </h2>
                  <p className="text-xs text-slate-400">
                    Predicted risk score trajectory across last {trendData.length} transactions
                  </p>
                </div>
                <span className="rounded-md border border-slate-800 bg-[#141D2F] px-2.5 py-1 font-mono text-[11px] text-slate-300">
                  Live API Feed
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={trendData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="fsBlueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#1e293b"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="time"
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={{ stroke: '#1e293b' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      tickFormatter={(v) => `${v}%`}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const pt = payload[0].payload as (typeof trendData)[number];
                        return (
                          <div className="rounded-lg border border-slate-700 bg-[#0B101B] px-3 py-2 text-xs shadow-xl">
                            <div className="font-mono font-semibold text-white">
                              {pt.transaction_id}
                            </div>
                            <div className="mt-1 flex items-center gap-3 font-mono">
                              <span className="text-blue-400">Risk: {pt.risk_pct}%</span>
                              <span className="text-slate-200">{formatINR(pt.amount)}</span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              Prediction: {pt.status}
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="risk_pct"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fill="url(#fsBlueGrad)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="fs-card p-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-white">
                  Transaction Risk Distribution
                </h2>
                <p className="text-xs text-slate-400">
                  Volume segmented by model risk tier
                </p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={distributionData}
                    margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="#1e293b"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={{ stroke: '#1e293b' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0].payload as (typeof distributionData)[number];
                        return (
                          <div className="rounded-lg border border-slate-700 bg-[#0B101B] px-3 py-1.5 text-xs">
                            <span className="text-slate-200">{item.name}: </span>
                            <span className="font-mono font-semibold text-white">
                              {item.count} tx
                            </span>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={42}>
                      {distributionData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Risk Category Breakdown + Recent Suspicious Table */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="fs-card p-5">
              <h2 className="text-sm font-semibold text-white">
                Risk Category Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Detected traffic patterns &amp; average risk
              </p>

              <div className="mt-4 space-y-3.5">
                {categories.map((cat) => {
                  const pct = totalTx > 0 ? Math.round((cat.count / totalTx) * 100) : 0;
                  return (
                    <div
                      key={cat.category}
                      className="rounded-lg border border-slate-800/80 bg-[#141D2F]/60 p-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200">{cat.label}</span>
                        <span className="font-mono text-slate-300">
                          {cat.count} tx ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            cat.avg_risk_pct >= 65
                              ? 'bg-red-500'
                              : cat.avg_risk_pct >= 35
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.max(6, cat.avg_risk_pct)}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{cat.flagged_count} flagged</span>
                        <span className="font-mono">
                          Avg risk {cat.avg_risk_pct}% · {formatINR(cat.total_amount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="fs-card flex flex-col p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Recent Suspicious Transactions
                  </h2>
                  <p className="text-xs text-slate-400">
                    Model-flagged transactions awaiting or under analyst review
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onNavigateTransactions}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
                >
                  View all
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {suspicious.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 py-10 text-center">
                  <ShieldCheck className="h-7 w-7 text-emerald-400" />
                  <p className="mt-2 text-xs font-medium text-slate-300">
                    No suspicious transactions flagged yet
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Trigger an attack simulation to inspect high-risk alerts here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="pb-2.5 pr-3">Transaction ID</th>
                        <th className="pb-2.5 pr-3">Customer / Merchant</th>
                        <th className="pb-2.5 pr-3 text-right">Amount</th>
                        <th className="pb-2.5 pr-3 text-center">Risk Score</th>
                        <th className="pb-2.5 pr-3">Prediction</th>
                        <th className="pb-2.5 text-right">Investigation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {suspicious.map((tx) => (
                        <tr
                          key={tx.transaction_id}
                          onClick={() => onInspectTransaction(tx)}
                          className="cursor-pointer transition-colors hover:bg-slate-800/40"
                        >
                          <td className="py-3 pr-3">
                            <div className="font-mono font-semibold text-slate-100">
                              {tx.transaction_id}
                            </div>
                            <div className="font-mono text-[10px] text-slate-500">
                              {formatShortTime(tx.timestamp)}
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="font-medium text-slate-200">
                              {tx.customer_name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {tx.merchant} · {tx.location}
                            </div>
                          </td>
                          <td className="py-3 pr-3 text-right font-mono font-semibold text-slate-100">
                            {formatINR(tx.features.amount)}
                          </td>
                          <td className="py-3 pr-3 text-center">
                            <RiskScorePill scorePct={tx.risk_percentage} />
                          </td>
                          <td className="py-3 pr-3">
                            <PredictionBadge status={tx.status} />
                          </td>
                          <td className="py-3 text-right">
                            <InvestigationBadge status={tx.investigation_status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
