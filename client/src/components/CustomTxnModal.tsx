import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Account, PaymentMethod } from '../types';

interface CustomTxnModalProps {
  open: boolean;
  accounts: Account[];
  onClose: () => void;
  onSubmit: (payload: {
    accountId: string;
    amount: number;
    city: string;
    merchant: string;
    newDevice: boolean;
    paymentMethod: PaymentMethod;
  }) => Promise<void>;
}

export const CustomTxnModal: React.FC<CustomTxnModalProps> = ({
  open,
  accounts,
  onClose,
  onSubmit,
}) => {
  const [accountId, setAccountId] = useState('');
  const [amount, setAmount] = useState('45000');
  const [city, setCity] = useState('London');
  const [merchant, setMerchant] = useState('Apple Store Online');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CARD');
  const [newDevice, setNewDevice] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (accounts.length > 0 && !accountId) {
      setAccountId(accounts[0].id);
    }
  }, [accounts, accountId]);

  if (!open) return null;

  const selectedAccount = accounts.find((a) => a.id === accountId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) return;
    setSubmitting(true);
    try {
      await onSubmit({
        accountId,
        amount: Number(amount) || 1000,
        city: city.trim() || 'Mumbai',
        merchant: merchant.trim() || 'Amazon India',
        newDevice,
        paymentMethod,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-[#1F2937] bg-[#111827] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1F2937] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Inject Custom Transaction
            </h2>
            <p className="text-xs text-slate-400">
              Test fraud rules against any account baseline live
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Target Account
            </label>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full rounded-lg border border-[#1F2937] bg-[#090D16] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.holderName} ({acc.city} · Avg ₹
                  {acc.avgTxnAmount.toLocaleString('en-IN')})
                </option>
              ))}
            </select>
            {selectedAccount && (
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                Trusted Device: {selectedAccount.deviceFingerprint}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Amount (₹)
              </label>
              <input
                type="number"
                min={1}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-[#1F2937] bg-[#090D16] px-3 py-2 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-lg border border-[#1F2937] bg-[#090D16] px-3 py-2 font-mono text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="UPI">UPI</option>
                <option value="CARD">CARD</option>
                <option value="NETBANKING">NETBANKING</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Merchant
              </label>
              <input
                type="text"
                required
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                className="w-full rounded-lg border border-[#1F2937] bg-[#090D16] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Transaction City
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-lg border border-[#1F2937] bg-[#090D16] px-3 py-2 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#1F2937] bg-[#090D16] px-3 py-2.5">
            <div>
              <span className="block text-xs font-medium text-slate-200">
                Simulate Unrecognized Device
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                Uses DEV-UNKNOWN-99 instead of trusted fingerprint
              </span>
            </div>
            <input
              type="checkbox"
              checked={newDevice}
              onChange={(e) => setNewDevice(e.target.checked)}
              className="h-4 w-4 accent-emerald-500"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1F2937] px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
            >
              {submitting ? 'Evaluating...' : 'Evaluate Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
