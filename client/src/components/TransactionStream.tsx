import React from 'react';
import { Search } from 'lucide-react';
import { Transaction, TxnStatus } from '../types';

export type StatusFilter = 'ALL' | TxnStatus;

interface TransactionStreamProps {
  transactions: Transaction[];
  selectedId: string | null;
  onSelect: (txn: Transaction) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

const FILTERS: Array<{ label: string; value: StatusFilter }> = [
  { label: 'ALL', value: 'ALL' },
  { label: 'BLOCKED', value: 'BLOCKED' },
  { label: 'OTP_CHALLENGE', value: 'OTP_CHALLENGE' },
  { label: 'APPROVED', value: 'APPROVED' },
];

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function getStatusBadge(status: TxnStatus) {
  if (status === 'APPROVED') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
        APPROVED
      </span>
    );
  }
  if (status === 'OTP_CHALLENGE') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-400">
        OTP_CHALLENGE
      </span>
    );
  }
  return (
    <span className="badge-blocked-pulse inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-400">
      <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
      BLOCKED
    </span>
  );
}

function getRiskBarColor(score: number): string {
  if (score >= 70) return 'bg-red-500';
  if (score >= 35) return 'bg-amber-500';
  return 'bg-emerald-500';
}

export const TransactionStream: React.FC<TransactionStreamProps> = ({
  transactions,
  selectedId,
  onSelect,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
}) => {
  const filtered = transactions.filter((txn) => {
    if (statusFilter !== 'ALL' && txn.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = [
        txn.account?.holderName,
        txn.account?.upiOrCardMask,
        txn.merchant,
        txn.city,
        txn.deviceId,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="flex h-[560px] flex-col rounded-xl border border-[#1F2937] bg-[#111827]">
      {/* Header & Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F2937] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Live Transaction Stream
          </h2>
          <p className="text-xs text-slate-400">
            Click any row to inspect Explainable AI risk telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search user, merchant, city..."
              className="w-44 rounded-lg border border-[#1F2937] bg-[#090D16] py-1.5 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none sm:w-52"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[#1F2937] bg-[#090D16] p-1">
            {FILTERS.map((f) => {
              const active = statusFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => onStatusFilterChange(f.value)}
                  className={`rounded-md px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label === 'OTP_CHALLENGE' ? 'OTP' : f.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 border-b border-[#1F2937] bg-[#090D16] text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-2.5 font-medium">Time</th>
              <th className="px-4 py-2.5 font-medium">Account Holder</th>
              <th className="px-4 py-2.5 font-medium">Merchant &amp; City</th>
              <th className="px-4 py-2.5 text-right font-medium">Amount</th>
              <th className="px-4 py-2.5 font-medium">Risk Score</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2937]/70">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-12 text-center text-xs text-slate-500"
                >
                  No transactions match the current filter.
                </td>
              </tr>
            ) : (
              filtered.map((txn) => {
                const isSelected = txn.id === selectedId;
                return (
                  <tr
                    key={txn.id}
                    onClick={() => onSelect(txn)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/40'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-400">
                      {formatTime(txn.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-100">
                        {txn.account?.holderName ?? 'Unknown'}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {txn.account?.upiOrCardMask}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-200">
                        {txn.merchant}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {txn.city} ·{' '}
                        <span className="font-mono text-slate-500">
                          {txn.paymentMethod}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-slate-100">
                      ₹{Math.round(txn.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all ${getRiskBarColor(
                              txn.riskScore
                            )}`}
                            style={{ width: `${txn.riskScore}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-slate-300">
                          {txn.riskScore}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {getStatusBadge(txn.status)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
