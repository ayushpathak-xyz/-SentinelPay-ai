import { ArrowRight, Globe, ShieldAlert, Smartphone, Terminal } from 'lucide-react';
import { formatINR, formatShortTime } from '../api';
import type { TransactionAnalysis, TransactionStatus } from '../types';

interface TransactionFeedProps {
  transactions: TransactionAnalysis[];
  selectedId: string | null;
  onSelect: (tx: TransactionAnalysis) => void;
}

function getStatusStyles(status: TransactionStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300';
    case '2FA REQUIRED':
      return 'border-amber-500/40 bg-amber-500/15 text-amber-300';
    case 'BLOCKED':
      return 'border-red-500/50 bg-red-500/20 text-red-300';
  }
}

function getRiskBadgeStyles(riskPct: number): string {
  if (riskPct >= 65) return 'bg-red-500/20 text-red-300 border-red-500/40';
  if (riskPct >= 35) return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
}

export function TransactionFeed({
  transactions,
  selectedId,
  onSelect,
}: TransactionFeedProps) {
  return (
    <div className="flex h-[480px] flex-col rounded-xl border border-slate-800/90 bg-[#0D1424]">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            Real-Time Transaction Feed
          </h2>
          <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-400">
            {transactions.length} events
          </span>
        </div>
        <span className="text-xs text-slate-500">Click any row for SHAP &amp; AI inspection</span>
      </div>

      {transactions.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
          <ShieldAlert className="h-9 w-9 text-slate-600" />
          <p className="text-sm font-medium text-slate-300">Awaiting live transactions</p>
          <p className="max-w-sm text-xs text-slate-500">
            Toggle <span className="text-cyan-400">Auto-Stream Traffic</span> or trigger one of the
            attack scenarios above to inspect sub-50ms XGBoost + Gemini 2.5 Flash detections.
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-[#0A101D] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <tr className="border-b border-slate-800/90">
                <th className="px-3.5 py-2.5">Transaction</th>
                <th className="px-3 py-2.5">User</th>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5 text-right">Amount</th>
                <th className="px-3 py-2.5 text-center">Risk Score</th>
                <th className="px-3 py-2.5 text-right">Latency</th>
                <th className="px-3.5 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {transactions.map((tx) => {
                const isSelected = tx.transaction_id === selectedId;
                const hasGeoJump =
                  tx.previous_location &&
                  tx.previous_location !== tx.location &&
                  tx.features.distance_from_last_tx_km >= 100;

                return (
                  <tr
                    key={tx.transaction_id}
                    onClick={() => onSelect(tx)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-cyan-500/10 ring-1 ring-inset ring-cyan-500/40'
                        : tx.status === 'BLOCKED'
                          ? 'bg-red-950/15 hover:bg-red-950/25'
                          : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-100">
                          {tx.transaction_id}
                        </span>
                        {tx.features.is_new_device === 1 && (
                          <span title="New Device Detected" className="text-amber-400">
                            <Smartphone className="h-3 w-3" />
                          </span>
                        )}
                        {tx.features.is_international === 1 && (
                          <span title="International Transaction" className="text-red-400">
                            <Globe className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                        <span>{tx.merchant}</span>
                        <span>·</span>
                        <span>{tx.payment_method}</span>
                        <span>·</span>
                        <span className="font-mono">{formatShortTime(tx.timestamp)}</span>
                      </div>
                    </td>

                    <td className="px-3 py-2.5 font-mono text-slate-300">{tx.user_id}</td>

                    <td className="px-3 py-2.5 text-slate-300">
                      {hasGeoJump ? (
                        <div className="flex items-center gap-1 text-[11px]">
                          <span className="text-slate-400">{tx.previous_location?.split(',')[0]}</span>
                          <ArrowRight className="h-3 w-3 text-red-400" />
                          <span className="font-medium text-amber-300">
                            {tx.location.split(',')[0]}
                          </span>
                        </div>
                      ) : (
                        <span>{tx.location}</span>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-100">
                      {formatINR(tx.features.amount)}
                    </td>

                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`inline-flex items-center justify-center rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${getRiskBadgeStyles(
                          tx.risk_percentage,
                        )}`}
                      >
                        {tx.risk_percentage}%
                      </span>
                    </td>

                    <td className="px-3 py-2.5 text-right font-mono tabular-nums text-emerald-400">
                      {tx.ml_latency_ms.toFixed(1)} ms
                    </td>

                    <td className="px-3.5 py-2.5 text-right">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold tracking-wide ${getStatusStyles(
                          tx.status,
                        )}`}
                      >
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
