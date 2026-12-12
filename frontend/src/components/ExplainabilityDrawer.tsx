import {
  AlertTriangle,
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Sparkles,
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
import { formatINR } from '../api';
import type { RecommendedAction, TransactionAnalysis } from '../types';

interface ExplainabilityDrawerProps {
  transaction: TransactionAnalysis | null;
}

function getActionBadge(action: RecommendedAction) {
  switch (action) {
    case 'FREEZE_ACCOUNT':
      return {
        label: 'FREEZE_ACCOUNT',
        classes: 'border-red-500/60 bg-red-500/20 text-red-200',
        icon: <Lock className="h-3.5 w-3.5 text-red-400" />,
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

export function ExplainabilityDrawer({ transaction }: ExplainabilityDrawerProps) {
  if (!transaction) {
    return (
      <aside className="flex h-[480px] flex-col items-center justify-center rounded-xl border border-slate-800/90 bg-[#0D1424] p-6 text-center">
        <Bot className="h-10 w-10 text-slate-600" />
        <h3 className="mt-3 text-sm font-semibold text-slate-200">
          AI Analyst &amp; SHAP Inspector
        </h3>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Select any transaction from the real-time feed to inspect Layer 1 SHAP drivers and
          Layer 2 Gemini SAR compliance reasoning.
        </p>
      </aside>
    );
  }

  const actionMeta = getActionBadge(transaction.ai_analyst.recommended_action);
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
      className={`flex h-[480px] flex-col overflow-y-auto rounded-xl border bg-[#0D1424] p-4 ${
        isHighRisk ? 'animate-pulse-danger border-red-500/50' : 'border-slate-800/90'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-bold text-white">
              {transaction.transaction_id}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-300">
              {transaction.scenario_tag.replace('_', ' ')}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            {transaction.merchant} · {transaction.payment_method} · {transaction.user_id}
          </p>
        </div>

        <div className="text-right">
          <div
            className={`font-mono text-xl font-bold tabular-nums ${
              transaction.risk_percentage >= 65
                ? 'text-red-400'
                : transaction.risk_percentage >= 35
                  ? 'text-amber-400'
                  : 'text-emerald-400'
            }`}
          >
            {transaction.risk_percentage}% Risk
          </div>
          <div className="flex items-center justify-end gap-1 text-[11px] font-mono text-slate-400">
            <Clock className="h-3 w-3 text-emerald-400" />
            <span>ML {transaction.ml_latency_ms.toFixed(2)}ms</span>
          </div>
        </div>
      </div>

      {/* Metadata Quick Grid */}
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div className="rounded-lg border border-slate-800/80 bg-[#080D1A] p-2">
          <span className="block text-[10px] uppercase text-slate-500">Amount</span>
          <span className="font-mono font-semibold text-slate-100">
            {formatINR(transaction.features.amount)}
          </span>
        </div>
        <div className="rounded-lg border border-slate-800/80 bg-[#080D1A] p-2">
          <span className="block text-[10px] uppercase text-slate-500">Geo Distance</span>
          <span className="font-mono font-semibold text-slate-100">
            {transaction.features.distance_from_last_tx_km.toFixed(1)} km
          </span>
        </div>
        <div className="rounded-lg border border-slate-800/80 bg-[#080D1A] p-2">
          <span className="block text-[10px] uppercase text-slate-500">10m Velocity</span>
          <span className="font-mono font-semibold text-slate-100">
            {transaction.features.tx_count_last_10min} tx
          </span>
        </div>
      </div>

      {/* Top Risk Drivers (SHAP Feature Contributions) */}
      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5 text-cyan-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Top Risk Drivers (SHAP)
            </h3>
          </div>
          <span className="font-mono text-[10px] text-slate-500">Feature Attribution %</span>
        </div>

        <div className="rounded-lg border border-slate-800/80 bg-[#080D1A] p-2.5">
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={shapData}
                layout="vertical"
                margin={{ top: 2, right: 16, left: 4, bottom: 2 }}
              >
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  hide
                />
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
                      <div className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs shadow-xl">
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
                <Bar dataKey="impact" radius={[0, 4, 4, 0]} barSize={16}>
                  {shapData.map((entry, idx) => (
                    <Cell
                      key={`shap-${idx}`}
                      fill={entry.increasesRisk ? '#ef4444' : '#10b981'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-1.5 space-y-1 border-t border-slate-800/80 pt-2">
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
                      ? 'text-red-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {factor.shap_value >= 0 ? `+${factor.shap_value.toFixed(2)}` : factor.shap_value.toFixed(2)}{' '}
                  ({factor.impact_pct.toFixed(0)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Gemini AI Audit Summary Card */}
      <div className="mt-4 flex-1">
        <div className="rounded-xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/40 via-[#0C1326] to-slate-900/90 p-3.5">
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

          <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
            {transaction.ai_analyst.summary}
          </p>

          <div className="mt-3 flex items-center justify-between border-t border-indigo-500/20 pt-2.5">
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
              Recommended Action
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold ${actionMeta.classes}`}
            >
              {actionMeta.icon}
              {actionMeta.label}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
