import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileSearch,
  Lock,
  ShieldAlert,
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
import { formatDateTime, formatINR, getInitials } from '../../api';
import type { InvestigationStatus, TransactionAnalysis } from '../../types';
import {
  ClassificationBadge,
  InvestigationBadge,
  PredictionBadge,
  RiskScorePill,
} from '../ui/Badges';

interface AIInvestigationViewProps {
  transactions: TransactionAnalysis[];
  selectedTxId: string | null;
  onSelectTx: (txId: string) => void;
  onUpdateInvestigation: (
    txId: string,
    status: InvestigationStatus,
    note?: string,
  ) => Promise<void>;
}

export function AIInvestigationView({
  transactions,
  selectedTxId,
  onSelectTx,
  onUpdateInvestigation,
}: AIInvestigationViewProps) {
  const [queueFilter, setQueueFilter] = useState<'FLAGGED' | 'ALL'>('FLAGGED');
  const [noteDraft, setNoteDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const queue = useMemo(() => {
    if (queueFilter === 'ALL') return transactions;
    const flagged = transactions.filter((t) => t.status !== 'APPROVED');
    return flagged.length > 0 ? flagged : transactions;
  }, [transactions, queueFilter]);

  const activeTx =
    transactions.find((t) => t.transaction_id === selectedTxId) ?? queue[0] ?? null;

  useEffect(() => {
    setNoteDraft(activeTx?.investigation_note ?? '');
  }, [activeTx?.transaction_id, activeTx?.investigation_note]);

  const handleDecision = async (status: InvestigationStatus) => {
    if (!activeTx) return;
    setSaving(true);
    try {
      await onUpdateInvestigation(
        activeTx.transaction_id,
        status,
        noteDraft.trim() || undefined,
      );
    } finally {
      setSaving(false);
    }
  };

  if (transactions.length === 0) {
    return (
      <div className="fs-card flex flex-col items-center justify-center p-14 text-center">
        <FileSearch className="h-9 w-9 text-slate-600" />
        <h2 className="mt-3 text-base font-semibold text-white">
          No cases in Investigation Queue
        </h2>
        <p className="mt-1 max-w-md text-xs text-slate-400">
          Score a transaction in Fraud Detection or run an attack scenario in Attack Simulator to
          inspect AI-generated evidence and record compliance verdicts.
        </p>
      </div>
    );
  }

  const shapBars = (activeTx?.top_shap_factors ?? []).map((f) => ({
    name: f.label,
    impact: Number(f.impact_pct.toFixed(1)),
    shap: f.shap_value,
    value: f.formatted_value,
    increasesRisk: f.direction === 'increases_risk',
  }));

  const evidenceBullets = activeTx
    ? [
        `Transaction amount ${formatINR(activeTx.features.amount)} (${activeTx.features.amount_ratio_to_user_avg.toFixed(1)}x customer baseline).`,
        `Geo-velocity distance from prior terminal: ${activeTx.features.distance_from_last_tx_km.toFixed(1)} km (${activeTx.previous_location || 'Origin'} → ${activeTx.location}).`,
        `10-minute velocity count: ${activeTx.features.tx_count_last_10min} tx | Merchant risk index: ${activeTx.features.merchant_risk_score.toFixed(2)}.`,
        `Device & channel posture: ${activeTx.features.is_new_device ? 'Unrecognized device' : 'Trusted device'} · ${activeTx.features.is_international ? 'Cross-border merchant' : 'Domestic gateway'} (${activeTx.payment_method}).`,
      ]
    : [];

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left Queue */}
      <aside className="fs-card flex max-h-[420px] flex-col overflow-hidden xl:col-span-4 xl:h-[660px] xl:max-h-none">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Investigation Queue</h2>
            <p className="text-[11px] text-slate-400">
              Select a transaction to audit evidence
            </p>
          </div>
          <div className="flex rounded-lg border border-slate-800 bg-[#090D16] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setQueueFilter('FLAGGED')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                queueFilter === 'FLAGGED'
                  ? 'bg-blue-600/25 text-blue-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Flagged
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('ALL')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                queueFilter === 'ALL'
                  ? 'bg-blue-600/25 text-blue-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({transactions.length})
            </button>
          </div>
        </div>

        <div className="flex-1 divide-y divide-slate-800/60 overflow-y-auto">
          {queue.map((tx) => {
            const selected = tx.transaction_id === activeTx?.transaction_id;
            return (
              <button
                key={tx.transaction_id}
                type="button"
                onClick={() => onSelectTx(tx.transaction_id)}
                className={`flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors ${
                  selected
                    ? 'bg-blue-600/12 border-l-2 border-l-blue-500'
                    : 'hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-white">
                    {tx.transaction_id}
                  </span>
                  <RiskScorePill scorePct={tx.risk_percentage} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate">
                    {tx.customer_name} · {tx.merchant}
                  </span>
                  <span className="font-mono font-medium text-slate-200">
                    {formatINR(tx.features.amount)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <PredictionBadge status={tx.status} />
                  <InvestigationBadge status={tx.investigation_status} />
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Workspace */}
      {activeTx && (
        <section className="fs-card flex flex-col gap-5 p-5 xl:col-span-8">
          {/* Case Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-[#141D2F] font-mono text-xs font-bold text-blue-300">
                {getInitials(activeTx.customer_name)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-mono text-base font-bold text-white">
                    {activeTx.transaction_id}
                  </h2>
                  <ClassificationBadge classification={activeTx.risk_classification} />
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {activeTx.customer_name} ({activeTx.user_id}) · {activeTx.merchant} ·{' '}
                  {formatDateTime(activeTx.timestamp)}
                </p>
              </div>
            </div>

            <div className="text-right">
              <div className="font-mono text-xl font-bold text-white">
                {formatINR(activeTx.features.amount)}
              </div>
              <div className="flex items-center justify-end gap-1 font-mono text-[11px] text-slate-400">
                <Clock className="h-3 w-3 text-emerald-400" />
                <span>ML {activeTx.ml_latency_ms.toFixed(2)}ms</span>
              </div>
            </div>
          </div>

          {/* Explicit Distinction: Model Prediction vs Verified Fraud Verdict */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#141D2F]/70 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Automated Model Prediction (Layer 1)
              </div>
              <div className="mt-2 flex items-center justify-between">
                <PredictionBadge status={activeTx.status} />
                <span className="font-mono text-sm font-bold text-slate-100">
                  {(activeTx.risk_score * 100).toFixed(1)}% probability
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                Statistical output from XGBoost classifier. Subject to compliance review.
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#141D2F]/70 p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Verified Fraud / Compliance Status (Human)
              </div>
              <div className="mt-2 flex items-center justify-between">
                <InvestigationBadge status={activeTx.investigation_status} />
                {activeTx.reviewed_at && (
                  <span className="font-mono text-[11px] text-slate-400">
                    Updated {formatDateTime(activeTx.reviewed_at)}
                  </span>
                )}
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                Official analyst determination recorded in case audit log.
              </p>
            </div>
          </div>

          {/* Evidence-Based AI Explanation */}
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/[0.06] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
                <Sparkles className="h-4 w-4" />
                <span>Evidence-Based AI Explanation (SAR)</span>
              </div>
              <span className="rounded-md border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 font-mono text-[10px] text-blue-200">
                {activeTx.ai_analyst.source === 'gemini-2.5-flash'
                  ? `Gemini 2.5 Flash · ${activeTx.ai_analyst.analyst_latency_ms.toFixed(0)}ms`
                  : activeTx.ai_analyst.source === 'rule-based-fallback'
                    ? 'Automated SAR Fallback'
                    : 'Layer 1 Cleared'}
              </span>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-100">
              {activeTx.ai_analyst.summary}
            </p>

            <ul className="mt-3 space-y-1.5 border-t border-blue-500/15 pt-3 text-xs text-slate-300">
              {evidenceBullets.map((bullet, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* SHAP Drivers Visual */}
          <div className="fs-card-elevated p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200">
                Top Model Feature Contributions (TreeSHAP)
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                System Action: {activeTx.ai_analyst.recommended_action}
              </span>
            </div>
            <div className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={shapBars}
                  layout="vertical"
                  margin={{ top: 2, right: 16, left: 4, bottom: 2 }}
                >
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fill: '#cbd5e1', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.06)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0].payload as (typeof shapBars)[number];
                      return (
                        <div className="rounded-lg border border-slate-700 bg-[#0B101B] px-2.5 py-1.5 text-xs">
                          <div className="font-semibold text-white">{item.name}</div>
                          <div className="font-mono text-slate-300">Value: {item.value}</div>
                          <div className="font-mono text-blue-400">
                            SHAP: {item.shap >= 0 ? `+${item.shap}` : item.shap} ({item.impact}%)
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="impact" radius={[0, 4, 4, 0]} barSize={14}>
                    {shapBars.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.increasesRisk ? '#ef4444' : '#10b981'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Suggested Review Actions */}
          <div className="rounded-xl border border-slate-800 bg-[#0B101B] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <UserCheck className="h-4 w-4 text-blue-400" />
              <span>Suggested Review Actions &amp; Case Disposition</span>
            </div>

            <textarea
              rows={2}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Optional compliance review note (e.g., customer confirmed travel via callback)..."
              className="mt-2.5 w-full rounded-lg border border-slate-800 bg-[#0F1623] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500/60"
            />

            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDecision('VERIFIED_FRAUD')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/25 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                Verify as Confirmed Fraud
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDecision('UNDER_REVIEW')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-blue-300 transition-colors hover:bg-blue-500/25 disabled:opacity-50"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                Escalate / Under Review
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDecision('FALSE_POSITIVE')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark False Positive
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDecision('UNREVIEWED')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#141D2F] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 disabled:opacity-50"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Reset to Unreviewed
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
