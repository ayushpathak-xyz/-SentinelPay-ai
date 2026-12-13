import { useMemo, useState } from 'react';
import { Eye, Search, ShieldCheck } from 'lucide-react';
import { formatDateTime, formatINR } from '../../api';
import type { InvestigationStatus, TransactionAnalysis } from '../../types';
import { InvestigationBadge, PredictionBadge, RiskScorePill } from '../ui/Badges';

interface TransactionsViewProps {
  transactions: TransactionAnalysis[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onUpdateInvestigation: (
    txId: string,
    status: InvestigationStatus,
  ) => Promise<void>;
  onInspectTransaction: (tx: TransactionAnalysis) => void;
}

export function TransactionsView({
  transactions,
  loading,
  searchQuery,
  onSearchChange,
  onUpdateInvestigation,
  onInspectTransaction,
}: TransactionsViewProps) {
  const [predictionFilter, setPredictionFilter] = useState<string>('ALL');
  const [investigationFilter, setInvestigationFilter] = useState<string>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (q) {
        const hit =
          tx.transaction_id.toLowerCase().includes(q) ||
          tx.customer_name.toLowerCase().includes(q) ||
          tx.user_id.toLowerCase().includes(q) ||
          tx.merchant.toLowerCase().includes(q) ||
          tx.location.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (predictionFilter !== 'ALL' && tx.status !== predictionFilter) {
        return false;
      }
      if (
        investigationFilter !== 'ALL' &&
        tx.investigation_status !== investigationFilter
      ) {
        return false;
      }
      return true;
    });
  }, [transactions, searchQuery, predictionFilter, investigationFilter]);

  const handleStatusChange = async (
    txId: string,
    nextStatus: InvestigationStatus,
  ) => {
    setUpdatingId(txId);
    try {
      await onUpdateInvestigation(txId, nextStatus);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="animate-view-enter space-y-6">
      {/* Open Filter Bar (No Box Wrapper) */}
      <section className="flex flex-col gap-3 border-b border-white/[0.07] pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter by Transaction ID, customer, merchant, or city..."
            className="fs-input pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <select
            aria-label="Filter by model prediction"
            value={predictionFilter}
            onChange={(e) => setPredictionFilter(e.target.value)}
            className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-slate-200 outline-none focus:border-blue-500/60"
          >
            <option value="ALL">All Predictions</option>
            <option value="BLOCKED">BLOCKED</option>
            <option value="2FA REQUIRED">2FA REQUIRED</option>
            <option value="APPROVED">APPROVED</option>
          </select>

          <select
            aria-label="Filter by investigation status"
            value={investigationFilter}
            onChange={(e) => setInvestigationFilter(e.target.value)}
            className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-slate-200 outline-none focus:border-blue-500/60"
          >
            <option value="ALL">All Investigation Statuses</option>
            <option value="UNREVIEWED">Unreviewed</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="VERIFIED_FRAUD">Verified Fraud</option>
            <option value="FALSE_POSITIVE">False Positive</option>
          </select>

          <span className="rounded-full bg-white/[0.04] px-3 py-1.5 font-mono text-[11px] text-slate-300">
            {filtered.length} / {transactions.length}
          </span>
        </div>
      </section>

      {/* Open Ledger Table */}
      <section>
        {loading && transactions.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            Loading transaction ledger...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ShieldCheck className="h-8 w-8 text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-300">
              {transactions.length === 0
                ? 'No transactions recorded yet'
                : 'No transactions match current filters'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {transactions.length === 0
                ? 'Score a payment in Fraud Detection or run scenarios in Attack Simulator.'
                : 'Reset your search or status filters to inspect all transactions.'}
            </p>
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  setPredictionFilter('ALL');
                  setInvestigationFilter('ALL');
                }}
                className="mt-4 rounded-full border border-white/10 px-4 py-1.5 text-xs font-medium text-blue-400 hover:bg-white/[0.04]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  <th className="pb-3 pr-4">Transaction ID</th>
                  <th className="pb-3 pr-4 text-right">Amount</th>
                  <th className="pb-3 pr-4">Timestamp</th>
                  <th className="pb-3 pr-4">Prediction</th>
                  <th className="pb-3 pr-4 text-center">Risk Score</th>
                  <th className="pb-3 pr-4">Investigation Status</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((tx) => (
                  <tr
                    key={tx.transaction_id}
                    className="transition-colors hover:bg-white/[0.025]"
                  >
                    <td className="py-3.5 pr-4">
                      <div className="font-mono font-semibold text-white">
                        {tx.transaction_id}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {tx.customer_name} · {tx.merchant} · {tx.location}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono font-semibold text-white">
                      {formatINR(tx.features.amount)}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-[11px] text-slate-400">
                      {formatDateTime(tx.timestamp)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <PredictionBadge status={tx.status} />
                    </td>
                    <td className="py-3.5 pr-4 text-center">
                      <RiskScorePill scorePct={tx.risk_percentage} />
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2">
                        <InvestigationBadge status={tx.investigation_status} />
                        <select
                          aria-label={`Investigation status for ${tx.transaction_id}`}
                          disabled={updatingId === tx.transaction_id}
                          value={tx.investigation_status}
                          onChange={(e) =>
                            void handleStatusChange(
                              tx.transaction_id,
                              e.target.value as InvestigationStatus,
                            )
                          }
                          className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-[11px] text-slate-300 outline-none focus:border-blue-500/60 disabled:opacity-50"
                        >
                          <option value="UNREVIEWED">Unreviewed</option>
                          <option value="UNDER_REVIEW">Under Review</option>
                          <option value="VERIFIED_FRAUD">Verified Fraud</option>
                          <option value="FALSE_POSITIVE">False Positive</option>
                        </select>
                      </div>
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectTransaction(tx)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-blue-500/40 hover:text-blue-300"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
