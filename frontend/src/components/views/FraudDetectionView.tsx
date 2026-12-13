import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Clock,
  Play,
  SlidersHorizontal,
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
import { formatINR } from '../../api';
import type { CustomTransactionInput, TransactionAnalysis } from '../../types';
import { ClassificationBadge, PredictionBadge } from '../ui/Badges';

interface FraudDetectionViewProps {
  onAnalyze: (payload: CustomTransactionInput) => Promise<TransactionAnalysis>;
  onOpenInvestigation: (tx: TransactionAnalysis) => void;
}

const PRESETS: { label: string; payload: CustomTransactionInput }[] = [
  {
    label: 'Safe Local UPI',
    payload: {
      customer_name: 'Priya Nair',
      merchant: 'Swiggy Instamart',
      payment_method: 'UPI',
      previous_location: 'Bengaluru, IN',
      location: 'Bengaluru, IN',
      amount: 640,
      hour_of_day: 19,
      tx_count_last_10min: 1,
      distance_from_last_tx_km: 2.4,
      amount_ratio_to_user_avg: 0.9,
      is_new_device: 0,
      is_international: 0,
      merchant_risk_score: 0.06,
    },
  },
  {
    label: 'Impossible Travel',
    payload: {
      customer_name: 'Aarav Sharma',
      merchant: 'Apex Electronics Hub',
      payment_method: 'Credit Card',
      previous_location: 'Bhopal, IN',
      location: 'Mumbai, IN',
      amount: 78500,
      hour_of_day: 2,
      tx_count_last_10min: 2,
      distance_from_last_tx_km: 778,
      amount_ratio_to_user_avg: 6.8,
      is_new_device: 1,
      is_international: 0,
      merchant_risk_score: 0.78,
    },
  },
  {
    label: 'Cross-Border Takeover',
    payload: {
      customer_name: 'Rohan Mehta',
      merchant: 'CryptoVault Exchange SG',
      payment_method: 'Credit Card',
      previous_location: 'New Delhi, IN',
      location: 'Singapore, SG',
      amount: 142000,
      hour_of_day: 3,
      tx_count_last_10min: 3,
      distance_from_last_tx_km: 4120,
      amount_ratio_to_user_avg: 9.4,
      is_new_device: 1,
      is_international: 1,
      merchant_risk_score: 0.91,
    },
  },
];

export function FraudDetectionView({
  onAnalyze,
  onOpenInvestigation,
}: FraudDetectionViewProps) {
  const [step, setStep] = useState<'input' | 'result'>('input');
  const [form, setForm] = useState<CustomTransactionInput>(PRESETS[1].payload);
  const [result, setResult] = useState<TransactionAnalysis | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const scored = await onAnalyze(form);
      setResult(scored);
      setStep('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prediction request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const featureContributions = result
    ? result.all_shap_factors.length > 0
      ? result.all_shap_factors
      : result.top_shap_factors
    : [];

  const chartData = featureContributions.slice(0, 6).map((f) => ({
    name: f.label,
    impact: Number(f.impact_pct.toFixed(1)),
    shap: f.shap_value,
    value: f.formatted_value,
    increasesRisk: f.direction === 'increases_risk',
  }));

  return (
    <div className="animate-view-enter space-y-8">
      {/* Step Switcher Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.02] p-1">
          <button
            type="button"
            onClick={() => setStep('input')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 ${
              step === 'input'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            1. Transaction Input
          </button>

          <button
            type="button"
            onClick={() => setStep('result')}
            disabled={!result}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
              step === 'result'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            2. Prediction &amp; SHAP Output
          </button>
        </div>

        <span className="text-xs text-slate-400">
          Connected live to <code className="text-blue-400">POST /api/analyze</code>
        </span>
      </div>

      {/* Step 1: Open Borderless Transaction Input Flow */}
      {step === 'input' && (
        <form
          onSubmit={handleSubmit}
          className="animate-panel-fade mx-auto max-w-4xl space-y-7 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                Configure Transaction Payload
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Choose a preset or enter raw telemetry parameters for sub-50ms XGBoost + SHAP scoring
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setForm(preset.payload)}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:text-blue-300"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1.5">
              <span className="text-slate-400">Customer Name</span>
              <input
                type="text"
                value={form.customer_name ?? ''}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className="fs-input"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Merchant</span>
              <input
                type="text"
                value={form.merchant ?? ''}
                onChange={(e) => setForm({ ...form, merchant: e.target.value })}
                className="fs-input"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Previous Location</span>
              <input
                type="text"
                value={form.previous_location ?? ''}
                onChange={(e) => setForm({ ...form, previous_location: e.target.value })}
                className="fs-input"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Current Location</span>
              <input
                type="text"
                value={form.location ?? ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="fs-input"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-slate-400">Amount (₹)</span>
              <input
                type="number"
                min={1}
                step="any"
                required
                value={form.amount}
                onChange={(e) =>
                  setForm({ ...form, amount: Math.max(1, Number(e.target.value) || 1) })
                }
                className="fs-input font-mono"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Payment Channel</span>
              <select
                value={form.payment_method ?? 'UPI'}
                onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                className="fs-input"
              >
                <option value="UPI">UPI</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Debit Card">Debit Card</option>
                <option value="NetBanking">NetBanking</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Geo-Jump Distance (km)</span>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={form.distance_from_last_tx_km}
                onChange={(e) =>
                  setForm({
                    ...form,
                    distance_from_last_tx_km: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="fs-input font-mono"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Tx Count (Last 10m)</span>
              <input
                type="number"
                min={0}
                required
                value={form.tx_count_last_10min}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tx_count_last_10min: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="fs-input font-mono"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Spend Ratio vs Avg</span>
              <input
                type="number"
                min={0.01}
                step="any"
                required
                value={form.amount_ratio_to_user_avg}
                onChange={(e) =>
                  setForm({
                    ...form,
                    amount_ratio_to_user_avg: Math.max(0.01, Number(e.target.value) || 1),
                  })
                }
                className="fs-input font-mono"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Merchant Risk (0.0 - 1.0)</span>
              <input
                type="number"
                min={0}
                max={1}
                step="any"
                required
                value={form.merchant_risk_score}
                onChange={(e) =>
                  setForm({
                    ...form,
                    merchant_risk_score: Math.min(1, Math.max(0, Number(e.target.value) || 0)),
                  })
                }
                className="fs-input font-mono"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-slate-400">Hour of Day (0 - 23)</span>
              <input
                type="number"
                min={0}
                max={23}
                required
                value={form.hour_of_day}
                onChange={(e) =>
                  setForm({
                    ...form,
                    hour_of_day: Math.min(23, Math.max(0, Number(e.target.value) || 0)),
                  })
                }
                className="fs-input font-mono"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.07] pt-5">
            <div className="flex flex-wrap gap-6">
              <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={form.is_new_device === 1}
                  onChange={(e) =>
                    setForm({ ...form, is_new_device: e.target.checked ? 1 : 0 })
                  }
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-blue-600"
                />
                <span>Unrecognized Device</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={form.is_international === 1}
                  onChange={(e) =>
                    setForm({ ...form, is_international: e.target.checked ? 1 : 0 })
                  }
                  className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-blue-600"
                />
                <span>International Merchant</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:bg-blue-500 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {submitting ? 'Running XGBoost + SHAP...' : 'Evaluate Fraud Risk'}
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-red-500/10 px-4 py-3 text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </form>
      )}

      {/* Step 2: Open Prediction & SHAP Attribution Results */}
      {step === 'result' && result && (
        <div className="animate-panel-fade space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep('input')}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.04] hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Edit Payload
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-white">
                    {result.transaction_id}
                  </span>
                  <PredictionBadge status={result.status} />
                </div>
                <p className="text-xs text-slate-400">
                  {result.customer_name} · {formatINR(result.features.amount)} at {result.merchant}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5 text-emerald-400" />
                ML Latency: {result.ml_latency_ms.toFixed(2)} ms
              </span>
              <button
                type="button"
                onClick={() => onOpenInvestigation(result)}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
              >
                Open in AI Investigation
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Open Metric Strip (No Heavy Boxes) */}
          <div className="grid grid-cols-1 gap-6 border-y border-white/[0.07] py-6 sm:grid-cols-3 sm:divide-x sm:divide-white/[0.07]">
            <div className="sm:pr-6">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Fraud Probability
              </div>
              <div className="mt-2 font-mono text-3xl font-bold text-white">
                {(result.risk_score * 100).toFixed(2)}%
              </div>
              <div className="mt-1 font-mono text-xs text-slate-500">
                raw p = {result.risk_score.toFixed(4)}
              </div>
            </div>

            <div className="sm:px-6">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Risk Score (0–100)
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={`font-mono text-3xl font-bold ${
                    result.risk_percentage >= 65
                      ? 'text-red-400'
                      : result.risk_percentage >= 35
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                  }`}
                >
                  {result.risk_percentage}
                </span>
                <span className="text-xs text-slate-500">/ 100</span>
              </div>
              <div className="mt-2.5 h-1.5 max-w-xs overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className={`h-full rounded-full ${
                    result.risk_percentage >= 65
                      ? 'bg-red-500'
                      : result.risk_percentage >= 35
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, result.risk_percentage)}%` }}
                />
              </div>
            </div>

            <div className="sm:pl-6">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Risk Classification
              </div>
              <div className="mt-2.5">
                <ClassificationBadge classification={result.risk_classification} />
              </div>
              <div className="mt-2 text-xs text-slate-400">
                Recommended:{' '}
                <span className="font-mono text-slate-200">{result.recommended_action}</span>
              </div>
            </div>
          </div>

          {/* Prediction Explanation */}
          <div className="border-l-2 border-blue-500 pl-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-300">
              <Sparkles className="h-4 w-4" />
              <span>Prediction Explanation</span>
              <span className="font-mono text-[11px] font-normal text-slate-400">
                ·{' '}
                {result.ai_analyst.source === 'gemini-2.5-flash'
                  ? 'Gemini 2.5 Flash'
                  : result.ai_analyst.source === 'rule-based-fallback'
                    ? 'Automated SAR Engine'
                    : 'Layer 1 Assessment'}
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200">
              {result.ai_analyst.summary}
            </p>
          </div>

          {/* Relevant Feature Contributions */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Relevant Feature Contributions (SHAP)
            </h3>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    layout="vertical"
                    margin={{ top: 2, right: 20, left: 6, bottom: 2 }}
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
                        const item = payload[0].payload as (typeof chartData)[number];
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
                    <Bar dataKey="impact" radius={[0, 6, 6, 0]} barSize={14}>
                      {chartData.map((entry, idx) => (
                        <Cell
                          key={idx}
                          fill={entry.increasesRisk ? '#ef4444' : '#10b981'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 content-start gap-2 sm:grid-cols-2">
                {featureContributions.map((f) => (
                  <div
                    key={f.feature}
                    className="flex items-center justify-between rounded-xl bg-white/[0.025] px-3 py-2 text-xs"
                  >
                    <span className="text-slate-300">
                      {f.label}:{' '}
                      <span className="font-mono text-white">{f.formatted_value}</span>
                    </span>
                    <span
                      className={`font-mono font-semibold ${
                        f.direction === 'increases_risk' ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {f.shap_value >= 0 ? `+${f.shap_value.toFixed(2)}` : f.shap_value.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
