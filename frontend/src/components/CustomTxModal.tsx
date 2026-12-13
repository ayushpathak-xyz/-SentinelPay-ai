import { useState } from 'react';
import { FlaskConical, Play, X } from 'lucide-react';
import type { CustomTransactionInput } from '../types';

interface CustomTxModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CustomTransactionInput) => Promise<void>;
  isSubmitting: boolean;
}

const DEFAULT_FORM: CustomTransactionInput = {
  customer_name: 'Aarav Sharma',
  merchant: 'Apex Electronics Hub',
  payment_method: 'Credit Card',
  previous_location: 'Bhopal, IN',
  location: 'Mumbai, IN',
  amount: 68500,
  hour_of_day: 2,
  tx_count_last_10min: 2,
  distance_from_last_tx_km: 778,
  amount_ratio_to_user_avg: 6.4,
  is_new_device: 1,
  is_international: 0,
  merchant_risk_score: 0.78,
};

export function CustomTxModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
}: CustomTxModalProps) {
  const [form, setForm] = useState<CustomTransactionInput>(DEFAULT_FORM);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-[#141B30] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-300">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">
                Interactive Transaction Sandbox
              </h3>
              <p className="text-xs text-slate-400">
                Send a custom payload directly to <code className="text-cyan-300">POST /api/analyze</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-slate-400">Customer Name</span>
              <input
                type="text"
                value={form.customer_name ?? ''}
                onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Merchant</span>
              <input
                type="text"
                value={form.merchant ?? ''}
                onChange={(e) => setForm({ ...form, merchant: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Origin City</span>
              <input
                type="text"
                value={form.previous_location ?? ''}
                onChange={(e) => setForm({ ...form, previous_location: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Transaction Location</span>
              <input
                type="text"
                value={form.location ?? ''}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-slate-400">Amount (₹)</span>
              <input
                type="number"
                min={1}
                step="any"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: Number(e.target.value) || 1 })}
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 font-mono text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Geo Distance (km)</span>
              <input
                type="number"
                min={0}
                step="any"
                value={form.distance_from_last_tx_km}
                onChange={(e) =>
                  setForm({ ...form, distance_from_last_tx_km: Number(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 font-mono text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">10m Velocity</span>
              <input
                type="number"
                min={0}
                value={form.tx_count_last_10min}
                onChange={(e) =>
                  setForm({ ...form, tx_count_last_10min: Number(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 font-mono text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Spend Ratio vs Avg</span>
              <input
                type="number"
                min={0.01}
                step="0.1"
                value={form.amount_ratio_to_user_avg}
                onChange={(e) =>
                  setForm({ ...form, amount_ratio_to_user_avg: Number(e.target.value) || 1 })
                }
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 font-mono text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Merchant Risk (0-1)</span>
              <input
                type="number"
                min={0}
                max={1}
                step="0.05"
                value={form.merchant_risk_score}
                onChange={(e) =>
                  setForm({ ...form, merchant_risk_score: Number(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 font-mono text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Hour (0-23)</span>
              <input
                type="number"
                min={0}
                max={23}
                value={form.hour_of_day}
                onChange={(e) => setForm({ ...form, hour_of_day: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-white/10 bg-[#0D1220] px-3 py-2 font-mono text-slate-100 outline-none focus:border-cyan-500/60"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={form.is_new_device === 1}
                onChange={(e) => setForm({ ...form, is_new_device: e.target.checked ? 1 : 0 })}
                className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-cyan-500"
              />
              <span>Unrecognized / New Device</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={form.is_international === 1}
                onChange={(e) => setForm({ ...form, is_international: e.target.checked ? 1 : 0 })}
                className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-cyan-500"
              />
              <span>International Merchant</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 transition-all hover:brightness-110 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              {isSubmitting ? 'Scoring...' : 'Run Hybrid Engine'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
