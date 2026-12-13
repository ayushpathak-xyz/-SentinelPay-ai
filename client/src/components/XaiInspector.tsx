import React, { useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  Cpu,
  MapPin,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { AnalystStatus, Transaction } from '../types';

interface XaiInspectorProps {
  transaction: Transaction | null;
  onResolveAlert: (
    alertId: string,
    analystStatus: Exclude<AnalystStatus, 'PENDING'>
  ) => Promise<void>;
}

const RULE_META: Record<string, { label: string; color: string }> = {
  VELOCITY_SPIKE: {
    label: 'VELOCITY_SPIKE',
    color: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
  AMOUNT_ANOMALY: {
    label: 'AMOUNT_ANOMALY',
    color: 'border-red-500/40 bg-red-500/10 text-red-300',
  },
  GEO_MISMATCH: {
    label: 'GEO_MISMATCH',
    color: 'border-red-500/40 bg-red-500/10 text-red-300',
  },
  NEW_DEVICE: {
    label: 'NEW_DEVICE',
    color: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
};

export const XaiInspector: React.FC<XaiInspectorProps> = ({
  transaction,
  onResolveAlert,
}) => {
  const [resolving, setResolving] = useState(false);

  if (!transaction) {
    return (
      <div className="flex h-[560px] flex-col items-center justify-center rounded-xl border border-[#1F2937] bg-[#111827] p-6 text-center">
        <Cpu className="mb-3 h-8 w-8 text-slate-600" />
        <p className="text-sm font-medium text-slate-300">
          No Transaction Selected
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Select a transaction from the stream to inspect Explainable AI
          scoring and triage alerts.
        </p>
      </div>
    );
  }

  const score = transaction.riskScore;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const gaugeColor =
    score >= 70 ? '#EF4444' : score >= 35 ? '#F59E0B' : '#10B981';

  const account = transaction.account;
  const deviceMatch = transaction.deviceId === account?.deviceFingerprint;
  const cityMatch =
    transaction.city.toLowerCase() === (account?.city ?? '').toLowerCase();
  const ratio = account?.avgTxnAmount
    ? (transaction.amount / account.avgTxnAmount).toFixed(1)
    : '1.0';

  const handleResolve = async (status: Exclude<AnalystStatus, 'PENDING'>) => {
    if (!transaction.alert) return;
    setResolving(true);
    try {
      await onResolveAlert(transaction.alert.id, status);
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="flex h-[560px] flex-col overflow-y-auto rounded-xl border border-[#1F2937] bg-[#111827]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#1F2937] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Explainable AI &amp; Alert Triage
          </h2>
          <p className="font-mono text-[11px] text-slate-500">
            TXN {transaction.id.slice(0, 8).toUpperCase()} ·{' '}
            {transaction.ipAddress}
          </p>
        </div>
        <span className="rounded-md border border-[#1F2937] bg-[#090D16] px-2 py-1 font-mono text-[11px] text-slate-300">
          {transaction.riskLevel} RISK
        </span>
      </div>

      <div className="flex-1 space-y-4 p-4">
        {/* Circular Risk Score Gauge + Merchant Summary */}
        <div className="flex items-center gap-4 rounded-xl border border-[#1F2937] bg-[#090D16] p-4">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke="#1F2937"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke={gaugeColor}
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className="font-mono text-2xl font-bold"
                style={{ color: gaugeColor }}
              >
                {score}
              </span>
              <span className="font-mono text-[10px] uppercase text-slate-500">
                / 100
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-slate-100">
              {transaction.merchant}
            </div>
            <div className="mt-0.5 font-mono text-lg font-bold text-slate-100">
              ₹{Math.round(transaction.amount).toLocaleString('en-IN')}
            </div>
            <div className="mt-1 truncate text-xs text-slate-400">
              {account?.holderName} ·{' '}
              <span className="font-mono text-[11px]">
                {account?.upiOrCardMask}
              </span>
            </div>
          </div>
        </div>

        {/* Plain-English AI Explanation */}
        <div className="rounded-xl border border-[#1F2937] bg-[#090D16] p-3.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Cpu className="h-3.5 w-3.5 text-emerald-400" />
            AI Decision Rationale
          </div>
          <p className="text-xs leading-relaxed text-slate-200">
            {transaction.aiExplanation}
          </p>
        </div>

        {/* Triggered Rules */}
        <div>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Triggered Risk Signals
          </div>
          {transaction.triggeredRules.length === 0 ? (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              NO_ANOMALIES_DETECTED
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {transaction.triggeredRules.map((rule) => {
                const meta = RULE_META[rule] ?? {
                  label: rule,
                  color: 'border-slate-700 bg-slate-800 text-slate-300',
                };
                return (
                  <span
                    key={rule}
                    className={`rounded-md border px-2 py-1 font-mono text-[11px] font-medium ${meta.color}`}
                  >
                    {meta.label}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Baseline Comparison */}
        <div className="space-y-2 rounded-xl border border-[#1F2937] bg-[#090D16] p-3.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Account Baseline Comparison
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs">
            <div className="flex items-center justify-between border-b border-[#1F2937]/70 pb-2">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Wallet className="h-3.5 w-3.5 text-slate-500" />
                Spend vs Avg
              </span>
              <span className="font-mono text-slate-200">
                ₹{Math.round(account?.avgTxnAmount ?? 0).toLocaleString('en-IN')}{' '}
                →{' '}
                <span
                  className={
                    Number(ratio) > 4 ? 'text-red-400 font-semibold' : 'text-emerald-400'
                  }
                >
                  ₹{Math.round(transaction.amount).toLocaleString('en-IN')} ({ratio}x)
                </span>
              </span>
            </div>

            <div className="flex items-center justify-between border-b border-[#1F2937]/70 pb-2">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Smartphone className="h-3.5 w-3.5 text-slate-500" />
                Device
              </span>
              <span className="font-mono text-[11px]">
                <span className="text-slate-400">{account?.deviceFingerprint}</span>{' '}
                →{' '}
                <span className={deviceMatch ? 'text-emerald-400' : 'text-red-400 font-semibold'}>
                  {transaction.deviceId}
                </span>
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                Geo Location
              </span>
              <span className="font-mono text-[11px]">
                <span className="text-slate-400">{account?.city}</span> →{' '}
                <span className={cityMatch ? 'text-emerald-400' : 'text-red-400 font-semibold'}>
                  {transaction.city}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Analyst Resolution Controls */}
        {transaction.alert && (
          <div className="rounded-xl border border-[#1F2937] bg-[#090D16] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                SOC Analyst Triage
              </span>
              <span
                className={`font-mono text-[11px] font-semibold ${
                  transaction.alert.analystStatus === 'PENDING'
                    ? 'text-amber-400'
                    : transaction.alert.analystStatus === 'CONFIRMED_FRAUD'
                    ? 'text-red-400'
                    : 'text-emerald-400'
                }`}
              >
                {transaction.alert.analystStatus}
              </span>
            </div>

            {transaction.alert.analystStatus === 'PENDING' ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={resolving}
                  onClick={() => handleResolve('CONFIRMED_FRAUD')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/25 disabled:opacity-50"
                >
                  <AlertOctagon className="h-3.5 w-3.5" />
                  Confirm Fraud
                </button>
                <button
                  type="button"
                  disabled={resolving}
                  onClick={() => handleResolve('FALSE_POSITIVE')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/25 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  False Positive
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Alert resolved as{' '}
                <span className="font-mono font-medium text-slate-200">
                  {transaction.alert.analystStatus}
                </span>
                {transaction.alert.analystStatus === 'FALSE_POSITIVE' &&
                  ' — transaction status updated to APPROVED.'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
