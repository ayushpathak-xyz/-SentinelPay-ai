import { formatInvestigationLabel } from '../../api';
import type {
  InvestigationStatus,
  RiskClassification,
  TransactionStatus,
} from '../../types';

export function PredictionBadge({ status }: { status: TransactionStatus }) {
  const styles: Record<TransactionStatus, string> = {
    APPROVED: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    '2FA REQUIRED': 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    BLOCKED: 'border-red-500/30 bg-red-500/12 text-red-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide ${styles[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'APPROVED'
            ? 'bg-emerald-400'
            : status === '2FA REQUIRED'
              ? 'bg-amber-400'
              : 'bg-red-400'
        }`}
      />
      {status}
    </span>
  );
}

export function InvestigationBadge({ status }: { status: InvestigationStatus }) {
  const styles: Record<InvestigationStatus, string> = {
    UNREVIEWED: 'border-slate-700 bg-slate-800/70 text-slate-300',
    UNDER_REVIEW: 'border-blue-500/35 bg-blue-500/12 text-blue-300',
    VERIFIED_FRAUD: 'border-red-500/35 bg-red-500/15 text-red-300',
    FALSE_POSITIVE: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300',
  };

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${styles[status]}`}
    >
      {formatInvestigationLabel(status)}
    </span>
  );
}

export function ClassificationBadge({
  classification,
}: {
  classification: RiskClassification;
}) {
  const map: Record<RiskClassification, { label: string; style: string }> = {
    LOW_RISK: {
      label: 'Low Risk',
      style: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    },
    ELEVATED_RISK: {
      label: 'Elevated Risk',
      style: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    },
    HIGH_RISK: {
      label: 'High Risk',
      style: 'border-red-500/30 bg-red-500/12 text-red-400',
    },
  };
  const cfg = map[classification];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium ${cfg.style}`}
    >
      {cfg.label}
    </span>
  );
}

export function RiskScorePill({ scorePct }: { scorePct: number }) {
  const tone =
    scorePct >= 65
      ? 'text-red-400 border-red-500/30 bg-red-500/10'
      : scorePct >= 35
        ? 'text-amber-400 border-amber-500/30 bg-amber-500/10'
        : 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${tone}`}
    >
      {scorePct}%
    </span>
  );
}
