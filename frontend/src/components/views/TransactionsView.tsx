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
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <section className="fs-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter by Transaction ID, customer, merchant, or city..."
            className="w-full rounded-lg border border-slate-800 bg-[#090D16] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-blue-500/60"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="flex items-center gap-2 text-slate-400">
            <span>Prediction:</span>
            <select
              value={predictionFilter}
              onChange={(e) => setPredictionFilter(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-blue-500/60"
            >
              <option value="ALL">All Predictions</option>
              <option value="BLOCKED">BLOCKED</option>
              <option value="2FA REQUIRED">2FA REQUIRED</option>
              <option value="APPROVED">APPROVED</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-slate-400">
            <span>Investigation:</span>
            <select
              value={investigationFilter}
              onChange={(e) => setInvestigationFilter(e.target.value)}
              className="rounded-lg border border-slate-800 bg-[#090D16] px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-blue-500/60"
            >
              <option value="ALL">All Statuses</option>
              <option value="UNREVIEWED">Unreviewed</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="VERIFIED_FRAUD">Verified Fraud</option>
              <option value="FALSE_POSITIVE">False Positive</option>
            </select>
          </label>

          <span className="rounded-md border border-slate-800 bg-[#141D2F] px-2.5 py-1.5 font-mono text-[11px] text-slate-300">
            {filtered.length} / {transactions.length}
          </span>
        </div>
      </section>

      {/* Transactions Table */}
      <section className="fs-card overflow-hidden">
        {loading && transactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Loading transaction ledger...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <ShieldCheck className="h-8 w-8 text-slate-600" />
            <p className="mt-2.5 text-sm font-medium text-slate-300">
              {transactions.length === 0
                ? 'No transactions recorded yet'
                : 'No transactions match current filters'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {transactions.length === 0
                ? 'Score a payment in Fraud Detection or run scenarios in Attack Simulator.'
                : 'Adjust your search term or status filters above.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#0B101B] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Prediction</th>
                  <th className="px-4 py-3 text-center">Risk Score</th>
                  <th className="px-4 py-3">Investigation Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filtered.map((tx) => (
                  <tr
                    key={tx.transaction_id}
                    className="transition-colors hover:bg-slate-800/35"
                  >
                    <td className="px-4 py-3">
                      <div className="font-mono font-semibold text-slate-100">
                        {tx.transaction_id}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {tx.customer_name} · {tx.merchant} · {tx.location}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-100">
                      {formatINR(tx.features.amount)}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                      {formatDateTime(tx.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <PredictionBadge status={tx.status} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <RiskScorePill scorePct={tx.risk_percentage} />
                    </td>
                    <td className="px-4 py-3">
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
                          className="rounded-md border border-slate-800 bg-[#090D16] px-2 py-1 text-[11px] text-slate-300 outline-none focus:border-blue-500/60 disabled:opacity-50"
                        >
                          <option value="UNREVIEWED">Unreviewed</option>
                          <option value="UNDER_REVIEW">Under Review</option>
                          <option value="VERIFIED_FRAUD">Verified Fraud</option>
                          <option value="FALSE_POSITIVE">False Positive</option>
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onInspectTransaction(tx)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#141D2F] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:border-blue-500/50 hover:text-blue-300"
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
