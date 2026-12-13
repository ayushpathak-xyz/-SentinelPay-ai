import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart2,
  Layers,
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

type OverviewPortion = 'trends' | 'categories' | 'suspicious';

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
  const [portion, setPortion] = useState<OverviewPortion>('trends');

  if (loading && !dashboard) {
    return (
      <div className="space-y-8 py-4">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-white/[0.03]" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-white/[0.02]" />
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertTriangle className="h-10 w-10 text-red-400" />
        <h2 className="mt-3 text-base font-semibold text-white">
          Unable to load dashboard telemetry
        </h2>
        <p className="mt-1 max-w-md text-xs text-slate-400">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition-all hover:bg-blue-500"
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
    { name: 'Low (<35%)', count: dashboard?.risk_distribution.low ?? 0, fill: '#10b981' },
    { name: 'Medium (35-64%)', count: dashboard?.risk_distribution.medium ?? 0, fill: '#f59e0b' },
    { name: 'High (≥65%)', count: dashboard?.risk_distribution.high ?? 0, fill: '#ef4444' },
  ];

  const trendData = dashboard?.fraud_trend ?? [];
  const categories = dashboard?.category_breakdown ?? [];
  const suspicious = dashboard?.recent_suspicious ?? [];

  return (
    <div className="animate-view-enter space-y-8">
      {/* Open Horizontal KPI Strip (No Box Grid) */}
      <section className="grid grid-cols-1 gap-6 border-b border-white/[0.07] pb-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-white/[0.07]">
        <div className="lg:pr-6">
          <div className="text-xs font-medium text-slate-400">Total Transactions</div>
          <div className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums text-white">
            {totalTx.toLocaleString('en-IN')}
          </div>
          <div className="mt-1 text-xs text-slate-500">Real-time events scored by ML</div>
        </div>

        <div className="lg:px-6">
          <div className="text-xs font-medium text-slate-400">Fraudulent Transactions</div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono text-3xl font-bold tracking-tight tabular-nums text-red-400">
              {flaggedTx.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-slate-400">
              {dashboard?.verified_fraud_count ?? 0} verified
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {dashboard?.blocked_count ?? 0} blocked · {dashboard?.challenge_count ?? 0} 2FA
          </div>
        </div>

        <div className="lg:px-6">
          <div className="text-xs font-medium text-slate-400">Flagged Transaction Value</div>
          <div className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums text-white">
            {formatINR(flaggedValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Exposure intercepted pre-settlement</div>
        </div>

        <div className="lg:pl-6">
          <div className="text-xs font-medium text-slate-400">Inference Latency &amp; AUC</div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono text-3xl font-bold tracking-tight tabular-nums text-emerald-400">
              {avgLatency > 0 ? `${avgLatency.toFixed(1)}ms` : '--'}
            </span>
            <span className="font-mono text-xs font-medium text-blue-400">
              {metrics ? `${(metrics.roc_auc * 100).toFixed(2)}% AUC` : ''}
            </span>
          </div>
          <div className="mt-1 text-xs text-slate-500">Sub-50ms Layer 1 scoring SLA</div>
        </div>
      </section>

      {/* Empty State */}
      {totalTx === 0 ? (
        <section className="flex flex-col items-center justify-center py-16 text-center">
          <div className="rounded-2xl bg-blue-500/10 p-4 text-blue-400">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-white">
            Ready for real-time payment telemetry
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
            Every metric reflects live XGBoost + TreeSHAP inferences. Generate a 6-transaction sample
            batch to explore trends, category breakdowns, and suspicious alerts.
          </p>
          <button
            type="button"
            onClick={onRunSampleBatch}
            disabled={isSeeding}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {isSeeding ? 'Scoring Sample Batch...' : 'Generate Sample Traffic Batch (6 Tx)'}
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          {/* Segmented Portion Switcher (One click opens one focused portion) */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.02] p-1">
              <button
                type="button"
                onClick={() => setPortion('trends')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 ${
                  portion === 'trends'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <BarChart2 className="h-3.5 w-3.5" />
                Trends &amp; Distribution
              </button>

              <button
                type="button"
                onClick={() => setPortion('categories')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 ${
                  portion === 'categories'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Category Breakdown
                <span className="font-mono text-[11px] opacity-80">({categories.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setPortion('suspicious')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 ${
                  portion === 'suspicious'
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Recent Suspicious
                <span className="rounded-full bg-red-500/20 px-1.5 py-0.2 font-mono text-[10px] text-red-300">
                  {suspicious.length}
                </span>
              </button>
            </div>

            {portion === 'trends' && (
              <button
                type="button"
                onClick={() => setPortion('categories')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
              >
                Next: Category Breakdown
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {portion === 'categories' && (
              <button
                type="button"
                onClick={() => setPortion('suspicious')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
              >
                Next: Recent Suspicious
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {portion === 'suspicious' && (
              <button
                type="button"
                onClick={onNavigateTransactions}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 transition-colors hover:text-blue-300"
              >
                Open Full Ledger
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Portion 1: Trends & Distribution */}
          {portion === 'trends' && (
            <section className="animate-panel-fade grid grid-cols-1 gap-8 pt-2 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <div className="mb-4">
                  <h2 className="text-sm font-semibold text-white">
                    Fraud Risk Trend Visualization
                  </h2>
                  <p className="text-xs text-slate-400">
                    Real-time risk probability trajectory across last {trendData.length} transactions
                  </p>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={trendData}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="spTrendGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(148,163,184,0.1)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="time"
                        tick={{ fill: '#64748b', fontSize: 11 }}
                        axisLine={false}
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
                            <div className="rounded-xl border border-white/10 bg-[#0B101B]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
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
                        strokeWidth={2.2}
                        fill="url(#spTrendGrad)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:border-l lg:border-white/[0.07] lg:pl-8">
                <div className="mb-4">
                  <h2 className="text-sm font-semibold text-white">
                    Risk Distribution
                  </h2>
                  <p className="text-xs text-slate-400">Transactions by ML risk tier</p>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={distributionData}
                      margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(148,163,184,0.1)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#64748b', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(148,163,184,0.05)' }}
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const item = payload[0].payload as (typeof distributionData)[number];
                          return (
                            <div className="rounded-xl border border-white/10 bg-[#0B101B] px-3 py-1.5 text-xs">
                              <span className="text-slate-200">{item.name}: </span>
                              <span className="font-mono font-semibold text-white">
                                {item.count} tx
                              </span>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={44}>
                        {distributionData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>
          )}

          {/* Portion 2: Risk Category Breakdown */}
          {portion === 'categories' && (
            <section className="animate-panel-fade space-y-4 pt-2">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Risk Category Breakdown
                </h2>
                <p className="text-xs text-slate-400">
                  Aggregated exposure and average model risk score per behavioral pattern
                </p>
              </div>

              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {categories.map((cat) => {
                  const pct = totalTx > 0 ? Math.round((cat.count / totalTx) * 100) : 0;
                  return (
                    <div
                      key={cat.category}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium text-white">{cat.label}</span>
                          <span className="font-mono text-xs text-slate-400">
                            {cat.count} tx ({pct}%)
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 max-w-md overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              cat.avg_risk_pct >= 65
                                ? 'bg-red-500'
                                : cat.avg_risk_pct >= 35
                                  ? 'bg-amber-500'
                                  : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.max(6, cat.avg_risk_pct)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-6 text-xs">
                        <div>
                          <div className="text-[11px] text-slate-500">Flagged</div>
                          <div className="font-mono font-semibold text-slate-200">
                            {cat.flagged_count}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500">Avg Risk</div>
                          <div className="font-mono font-semibold text-slate-200">
                            {cat.avg_risk_pct}%
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] text-slate-500">Volume</div>
                          <div className="font-mono font-semibold text-white">
                            {formatINR(cat.total_amount)}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Portion 3: Recent Suspicious Transactions */}
          {portion === 'suspicious' && (
            <section className="animate-panel-fade space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Recent Suspicious Transactions
                  </h2>
                  <p className="text-xs text-slate-400">
                    Click any flagged payment to launch AI Investigation
                  </p>
                </div>
              </div>

              {suspicious.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <ShieldCheck className="h-7 w-7 text-emerald-400" />
                  <p className="mt-2 text-xs font-medium text-slate-300">
                    No suspicious transactions flagged yet
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        <th className="pb-3 pr-4">Transaction ID</th>
                        <th className="pb-3 pr-4">Customer &amp; Merchant</th>
                        <th className="pb-3 pr-4 text-right">Amount</th>
                        <th className="pb-3 pr-4 text-center">Risk Score</th>
                        <th className="pb-3 pr-4">Prediction</th>
                        <th className="pb-3 text-right">Investigation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05]">
                      {suspicious.map((tx) => (
                        <tr
                          key={tx.transaction_id}
                          onClick={() => onInspectTransaction(tx)}
                          className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                        >
                          <td className="py-3.5 pr-4">
                            <div className="font-mono font-semibold text-white">
                              {tx.transaction_id}
                            </div>
                            <div className="font-mono text-[10px] text-slate-500">
                              {formatShortTime(tx.timestamp)}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4">
                            <div className="font-medium text-slate-200">{tx.customer_name}</div>
                            <div className="text-[11px] text-slate-400">
                              {tx.merchant} · {tx.location}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 text-right font-mono font-semibold text-white">
                            {formatINR(tx.features.amount)}
                          </td>
                          <td className="py-3.5 pr-4 text-center">
                            <RiskScorePill scorePct={tx.risk_percentage} />
                          </td>
                          <td className="py-3.5 pr-4">
                            <PredictionBadge status={tx.status} />
                          </td>
                          <td className="py-3.5 text-right">
                            <InvestigationBadge status={tx.investigation_status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
