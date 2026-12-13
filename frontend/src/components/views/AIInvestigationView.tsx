import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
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

type InvestigationPortion = 'evidence' | 'shap' | 'verdict';

export function AIInvestigationView({
  transactions,
  selectedTxId,
  onSelectTx,
  onUpdateInvestigation,
}: AIInvestigationViewProps) {
  const [queueFilter, setQueueFilter] = useState<'FLAGGED' | 'ALL'>('FLAGGED');
  const [portion, setPortion] = useState<InvestigationPortion>('evidence');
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
      <div className="animate-view-enter flex flex-col items-center justify-center py-20 text-center">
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
    <div className="animate-view-enter grid grid-cols-1 gap-8 xl:grid-cols-12">
      {/* Left Open Case List */}
      <aside className="flex max-h-[380px] flex-col xl:col-span-4 xl:h-[640px] xl:max-h-none xl:border-r xl:border-white/[0.07] xl:pr-6">
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-white">Case Queue</h2>
            <p className="text-[11px] text-slate-400">Select a payment to inspect</p>
          </div>
          <div className="flex rounded-full border border-white/[0.07] bg-white/[0.02] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setQueueFilter('FLAGGED')}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                queueFilter === 'FLAGGED'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Flagged
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('ALL')}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                queueFilter === 'ALL'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({transactions.length})
            </button>
          </div>
        </div>

        <div className="flex-1 divide-y divide-white/[0.05] overflow-y-auto pt-1">
          {queue.map((tx) => {
            const selected = tx.transaction_id === activeTx?.transaction_id;
            return (
              <button
                key={tx.transaction_id}
                type="button"
                onClick={() => onSelectTx(tx.transaction_id)}
                className={`flex w-full flex-col gap-1.5 rounded-xl px-3 py-3 text-left transition-all ${
                  selected
                    ? 'bg-blue-600/12 ring-1 ring-inset ring-blue-500/30'
                    : 'hover:bg-white/[0.03]'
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

      {/* Right Progressive Workspace */}
      {activeTx && (
        <section className="space-y-6 xl:col-span-8">
          {/* Case Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.07] pb-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.05] font-mono text-xs font-bold text-blue-300">
                {getInitials(activeTx.customer_name)}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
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
              <div className="font-mono text-2xl font-bold text-white">
                {formatINR(activeTx.features.amount)}
              </div>
              <div className="mt-0.5 flex items-center justify-end gap-1 font-mono text-[11px] text-slate-400">
                <Clock className="h-3 w-3 text-emerald-400" />
                <span>ML {activeTx.ml_latency_ms.toFixed(2)}ms</span>
              </div>
            </div>
          </div>

          {/* Model Prediction vs Verified Fraud Strip */}
          <div className="grid grid-cols-1 gap-6 border-b border-white/[0.07] pb-5 sm:grid-cols-2 sm:divide-x sm:divide-white/[0.07]">
            <div className="sm:pr-6">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Automated Model Prediction (Layer 1)
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <PredictionBadge status={activeTx.status} />
                <span className="font-mono text-sm font-bold text-white">
                  {(activeTx.risk_score * 100).toFixed(1)}% probability
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Statistical XGBoost inference — pending human verification.
              </p>
            </div>

            <div className="sm:pl-6">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Verified Fraud / Compliance Verdict (Human)
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <InvestigationBadge status={activeTx.investigation_status} />
                {activeTx.reviewed_at && (
                  <span className="font-mono text-[11px] text-slate-400">
                    {formatDateTime(activeTx.reviewed_at)}
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Official compliance determination logged by Risk Operations.
              </p>
            </div>
          </div>

          {/* Progressive Portion Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.02] p-1">
              <button
                type="button"
                onClick={() => setPortion('evidence')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  portion === 'evidence'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Evidence &amp; AI Summary
              </button>

              <button
                type="button"
                onClick={() => setPortion('shap')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  portion === 'shap'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                SHAP Attribution
              </button>

              <button
                type="button"
                onClick={() => setPortion('verdict')}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  portion === 'verdict'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                Review &amp; Verdict
              </button>
            </div>

            {portion === 'evidence' && (
              <button
                type="button"
                onClick={() => setPortion('shap')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Next: SHAP Attribution
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {portion === 'shap' && (
              <button
                type="button"
                onClick={() => setPortion('verdict')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Proceed to Review Verdict
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Portion 1: Evidence & AI Summary */}
          {portion === 'evidence' && (
            <div className="animate-panel-fade space-y-5">
              <div className="border-l-2 border-blue-500 pl-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-300">
                  <Sparkles className="h-4 w-4" />
                  <span>Evidence-Based AI Explanation (SAR)</span>
                  <span className="font-mono text-[11px] font-normal text-slate-400">
                    ·{' '}
                    {activeTx.ai_analyst.source === 'gemini-2.5-flash'
                      ? `Gemini 2.5 Flash (${activeTx.ai_analyst.analyst_latency_ms.toFixed(0)}ms)`
                      : activeTx.ai_analyst.source === 'rule-based-fallback'
                        ? 'Automated SAR Fallback'
                        : 'Layer 1 Cleared'}
                  </span>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-100">
                  {activeTx.ai_analyst.summary}
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Observed Telemetry Evidence
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  {evidenceBullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-400" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Portion 2: SHAP Attribution */}
          {portion === 'shap' && (
            <div className="animate-panel-fade space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Top Model Feature Contributions (TreeSHAP)
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  Recommended Action: {activeTx.ai_analyst.recommended_action}
                </span>
              </div>

              <div className="h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={shapBars}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
                  >
                    <XAxis type="number" domain={[0, 100]} hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={132}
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
                          <div className="rounded-xl border border-white/10 bg-[#0B101B] px-2.5 py-1.5 text-xs">
                            <div className="font-semibold text-white">{item.name}</div>
                            <div className="font-mono text-slate-300">Value: {item.value}</div>
                            <div className="font-mono text-blue-400">
                              SHAP: {item.shap >= 0 ? `+${item.shap}` : item.shap} ({item.impact}%)
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="impact" radius={[0, 6, 6, 0]} barSize={16}>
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
          )}

          {/* Portion 3: Suggested Review Actions & Case Disposition */}
          {portion === 'verdict' && (
            <div className="animate-panel-fade space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Suggested Review Actions &amp; Case Disposition
                </h3>
                <p className="text-xs text-slate-400">
                  Record an official compliance verdict to distinguish verified fraud from model
                  predictions
                </p>
              </div>

              <textarea
                rows={3}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Optional compliance review note (e.g., customer confirmed travel via callback)..."
                className="fs-input"
              />

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDecision('VERIFIED_FRAUD')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/25 disabled:opacity-50"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Verify as Confirmed Fraud
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDecision('UNDER_REVIEW')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 px-4 py-2 text-xs font-semibold text-blue-300 transition-colors hover:bg-blue-500/25 disabled:opacity-50"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Escalate / Under Review
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDecision('FALSE_POSITIVE')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark False Positive
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDecision('UNREVIEWED')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.04] disabled:opacity-50"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Reset to Unreviewed
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
