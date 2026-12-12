import {
  AlertTriangle,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR, getInitials } from '../api';
import type { RecommendedAction, TransactionAnalysis } from '../types';

interface ExplainabilityDrawerProps {
  transaction: TransactionAnalysis | null;
  analystDecisions: Record<string, RecommendedAction>;
  onAnalystDecision: (transactionId: string, decision: RecommendedAction) => void;
}

function getActionBadge(action: RecommendedAction) {
  switch (action) {
    case 'FREEZE_ACCOUNT':
      return {
        label: 'FREEZE_ACCOUNT',
        classes: 'border-rose-500/60 bg-rose-500/20 text-rose-200',
        icon: <Lock className="h-3.5 w-3.5 text-rose-400" />,
      };
    case 'CHALLENGE_2FA':
      return {
        label: 'CHALLENGE_2FA',
        classes: 'border-amber-500/50 bg-amber-500/20 text-amber-200',
        icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />,
      };
    case 'APPROVE':
      return {
        label: 'APPROVE',
        classes: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
        icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />,
      };
  }
}

export function ExplainabilityDrawer({
  transaction,
  analystDecisions,
  onAnalystDecision,
}: ExplainabilityDrawerProps) {
  if (!transaction) {
    return (
      <aside className="soc-card flex h-[520px] flex-col items-center justify-center p-6 text-center">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <Bot className="h-8 w-8 text-cyan-400/70" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-200">
          AI Analyst &amp; SHAP Inspector
        </h3>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Select any transaction from the live feed to inspect Layer 1 TreeSHAP risk drivers and
          Layer 2 Gemini 2.5 Flash compliance reasoning.
        </p>
      </aside>
    );
  }

  const effectiveDecision =
    analystDecisions[transaction.transaction_id] ?? transaction.ai_analyst.recommended_action;
  const hasOverride = Boolean(analystDecisions[transaction.transaction_id]);
  const actionMeta = getActionBadge(effectiveDecision);

  const shapData = transaction.top_shap_factors.map((factor) => ({
    name: factor.label,
    impact: Number(factor.impact_pct.toFixed(1)),
    shap: factor.shap_value,
    formattedValue: factor.formatted_value,
    increasesRisk: factor.direction === 'increases_risk',
  }));

  const isHighRisk = transaction.risk_score >= 0.65;

  return (
    <aside
      className={`soc-card flex h-[520px] flex-col overflow-y-auto p-4 ${
        isHighRisk ? 'animate-pulse-danger border-rose-500/50' : ''
      }`}
    >
      {/* Header with Persona & Risk Score */}
      <div className="flex items-start justify-between gap-2 border-b border-white/[0.08] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 font-mono text-xs font-bold text-cyan-200">
            {getInitials(transaction.customer_name)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-white">
                {transaction.transaction_id}
              </span>
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-300">
                {transaction.scenario_tag.replace('_', ' ')}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              <span className="text-slate-200">{transaction.customer_name || transaction.user_id}</span>
              {' · '}
              {transaction.merchant} · {transaction.payment_method}
            </p>
          </div>
        </div>

        <div className="text-right">
          <div
            className={`font-mono text-lg font-bold tabular-nums ${
              transaction.risk_percentage >= 65
                ? 'text-rose-400'
                : transaction.risk_percentage >= 35
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
          >
            {transaction.risk_percentage}% Risk
          </div>
          <div className="flex items-center justify-end gap-1 font-mono text-[11px] text-slate-400">
            <Clock className="h-3 w-3 text-emerald-400" />
            <span>ML {transaction.ml_latency_ms.toFixed(2)}ms</span>
          </div>
        </div>
      </div>

      {/* Visual Risk Meter */}
      <div className="mt-3">
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              transaction.risk_percentage >= 65
                ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                : transaction.risk_percentage >= 35
                  ? 'bg-amber-400'
                  : 'bg-emerald-400'
            }`}
            style={{ width: `${Math.max(4, transaction.risk_percentage)}%` }}
          />
        </div>
      </div>

      {/* Metadata Quick Grid */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-xl border border-white/[0.06] bg-[#070C18] p-2.5">
          <span className="block text-[10px] uppercase text-slate-500">Amount</span>
          <span className="font-mono font-semibold text-slate-100">
            {formatINR(transaction.features.amount)}
          </span>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#070C18] p-2.5">
          <span className="block text-[10px] uppercase text-slate-500">Geo Distance</span>
          <span className="font-mono font-semibold text-slate-100">
            {transaction.features.distance_from_last_tx_km.toFixed(1)} km
          </span>
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-[#070C18] p-2.5">
          <span className="block text-[10px] uppercase text-slate-500">10m Velocity</span>
          <span className="font-mono font-semibold text-slate-100">
            {transaction.features.tx_count_last_10min} tx
          </span>
        </div>
      </div>

      {/* Top Risk Drivers (SHAP Feature Contributions) */}
      <div className="mt-3.5">
        <div className="mb-1.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-cyan-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Top Risk Drivers (SHAP)
            </h3>
          </div>
          <span className="font-mono text-[10px] text-slate-500">Attribution %</span>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-[#070C18] p-2.5">
          <div className="h-28 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={shapData}
                layout="vertical"
                margin={{ top: 2, right: 16, left: 4, bottom: 2 }}
              >
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={122}
                  tick={{ fill: '#cbd5e1', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0].payload as (typeof shapData)[number];
                    return (
                      <div className="rounded-lg border border-white/10 bg-slate-950 px-2.5 py-1.5 text-xs shadow-xl">
                        <div className="font-semibold text-slate-100">{item.name}</div>
                        <div className="font-mono text-slate-300">
                          Value: {item.formattedValue}
                        </div>
                        <div className="font-mono text-cyan-300">
                          SHAP: {item.shap >= 0 ? `+${item.shap}` : item.shap} ({item.impact}%)
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="impact" radius={[0, 6, 6, 0]} barSize={14}>
                  {shapData.map((entry, idx) => (
                    <Cell
                      key={`shap-${idx}`}
                      fill={entry.increasesRisk ? '#f43f5e' : '#10b981'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-1 space-y-1 border-t border-white/[0.06] pt-2">
            {transaction.top_shap_factors.map((factor) => (
              <div
                key={factor.feature}
                className="flex items-center justify-between text-[11px]"
              >
                <span className="text-slate-400">
                  {factor.label}:{' '}
                  <span className="font-mono text-slate-200">{factor.formatted_value}</span>
                </span>
                <span
                  className={`font-mono font-semibold ${
                    factor.direction === 'increases_risk'
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {factor.shap_value >= 0
                    ? `+${factor.shap_value.toFixed(2)}`
                    : factor.shap_value.toFixed(2)}{' '}
                  ({factor.impact_pct.toFixed(0)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Gemini AI Audit Summary Card + Human-in-the-loop Analyst Controls */}
      <div className="mt-3.5 flex-1">
        <div className="rounded-xl border border-indigo-400/25 bg-gradient-to-br from-indigo-950/45 via-[#0B1224] to-slate-900/90 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                Gemini AI Audit Summary (SAR)
              </h3>
            </div>
            <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 font-mono text-[10px] text-indigo-200">
              {transaction.ai_analyst.source === 'gemini-2.5-flash'
                ? `Gemini 2.5 Flash · ${transaction.ai_analyst.analyst_latency_ms.toFixed(0)}ms`
                : transaction.ai_analyst.source === 'rule-based-fallback'
                  ? 'SAR Fallback Engine'
                  : 'Layer 1 Cleared'}
            </span>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-200">
            {transaction.ai_analyst.summary}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-400/15 pt-2.5">
            <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
              {hasOverride ? (
                <UserCheck className="h-3.5 w-3.5 text-cyan-400" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
              )}
              {hasOverride ? 'Analyst Decision' : 'Recommended Action'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold ${actionMeta.classes}`}
            >
              {actionMeta.icon}
              {actionMeta.label}
            </span>
          </div>

          {/* Human-in-the-loop Quick Actions */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAnalystDecision(transaction.transaction_id, 'FREEZE_ACCOUNT')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                effectiveDecision === 'FREEZE_ACCOUNT'
                  ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-rose-500/40 hover:text-rose-200'
              }`}
            >
              Confirm Freeze
            </button>
            <button
              type="button"
              onClick={() => onAnalystDecision(transaction.transaction_id, 'CHALLENGE_2FA')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                effectiveDecision === 'CHALLENGE_2FA'
                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-amber-500/40 hover:text-amber-200'
              }`}
            >
              Send 2FA
            </button>
            <button
              type="button"
              onClick={() => onAnalystDecision(transaction.transaction_id, 'APPROVE')}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                effectiveDecision === 'APPROVE'
                  ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-emerald-500/40 hover:text-emerald-200'
              }`}
            >
              Mark Safe
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
