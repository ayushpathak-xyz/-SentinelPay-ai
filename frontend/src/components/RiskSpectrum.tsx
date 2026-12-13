import { useMemo } from 'react';
import type { TransactionAnalysis } from '../types';

interface RiskSpectrumProps {
  transactions: TransactionAnalysis[];
  selectedId: string | null;
  onSelect: (tx: TransactionAnalysis) => void;
}

const ZONES = [
  { from: 0, to: 35, label: 'Approve', note: 'settles instantly', tone: 'bg-emerald-400/70' },
  { from: 35, to: 65, label: 'Step-up check', note: '2FA before settlement', tone: 'bg-amber-300/80' },
  { from: 65, to: 100, label: 'Analyst review', note: 'AI report, blocked if severe', tone: 'bg-rose-400/80' },
];

function markerTone(pct: number): string {
  if (pct >= 65) return 'bg-rose-300 ring-rose-300/40';
  if (pct >= 35) return 'bg-amber-200 ring-amber-200/40';
  return 'bg-emerald-300 ring-emerald-300/40';
}

export function RiskSpectrum({ transactions, selectedId, onSelect }: RiskSpectrumProps) {
  const recent = useMemo(() => transactions.slice(0, 40), [transactions]);

  // Spread markers that land on the same score so they stay individually clickable.
  const placed = useMemo(() => {
    const lanes: number[][] = [];
    return recent.map((tx) => {
      const x = Math.min(99, Math.max(1, tx.risk_percentage));
      let lane = 0;
      while ((lanes[lane] ?? []).some((other) => Math.abs(other - x) < 1.6)) lane += 1;
      (lanes[lane] ??= []).push(x);
      return { tx, x, lane: Math.min(lane, 3) };
    });
  }, [recent]);

  return (
    <section className="soc-card p-5" aria-label="Risk spectrum of recent transactions">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">Where recent payments landed</h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Each dot is a transaction placed by its fraud score. Select one to inspect it.
          </p>
        </div>
        <p className="num text-sm text-slate-400">
          {recent.length === 0 ? 'No payments yet' : `${recent.length} most recent`}
        </p>
      </div>

      <div className="relative mt-5 h-[86px]">
        <div className="absolute inset-x-0 top-[44px] flex h-2.5 gap-1">
          {ZONES.map((z) => (
            <div
              key={z.label}
              className={`h-full rounded-full ${z.tone} opacity-40`}
              style={{ width: `${z.to - z.from}%` }}
            />
          ))}
        </div>

        {placed.map(({ tx, x, lane }) => {
          const selected = tx.transaction_id === selectedId;
          return (
            <button
              key={tx.transaction_id}
              type="button"
              onClick={() => onSelect(tx)}
              title={`${tx.transaction_id}: ${tx.risk_percentage}% risk, ${tx.status}`}
              aria-label={`${tx.transaction_id}, ${tx.risk_percentage} percent risk, ${tx.status}`}
              className={`absolute rounded-full ring-4 transition-transform hover:scale-125 ${markerTone(
                tx.risk_percentage,
              )} ${selected ? 'z-10 h-5 w-5 ring-8 !ring-white/25' : 'h-3.5 w-3.5'}`}
              style={{
                left: `${x}%`,
                top: `${49 - lane * 15}px`,
                transform: 'translate(-50%, -50%)',
                animation: 'marker-in 0.35s ease-out',
              }}
            />
          );
        })}

        {recent.length === 0 && (
          <p className="absolute inset-x-0 top-1 text-center text-sm text-slate-500">
            Run a scenario above to place the first payment on the scale.
          </p>
        )}
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1 text-xs">
        {ZONES.map((z) => (
          <div key={z.label} style={{ width: '100%' }}>
            <p className="font-medium text-slate-200">{z.label}</p>
            <p className="text-slate-500">
              {z.from}–{z.to}% · {z.note}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
