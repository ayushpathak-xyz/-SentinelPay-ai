import { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { AnalyticsRow } from './components/AnalyticsRow';
import { CustomTxnModal } from './components/CustomTxnModal';
import { KpiBentoGrid } from './components/KpiBentoGrid';
import { TopCommandBar } from './components/TopCommandBar';
import { StatusFilter, TransactionStream } from './components/TransactionStream';
import { XaiInspector } from './components/XaiInspector';
import {
  fetchAccounts,
  fetchAnalyticsSummary,
  fetchSimulatorStatus,
  fetchTransactions,
  resolveFraudAlert,
  toggleSimulator,
  triggerAttack,
} from './services/api';
import {
  Account,
  AnalyticsSummary,
  AnalystStatus,
  AttackType,
  PaymentMethod,
  Transaction,
} from './types';

const SOCKET_URL = import.meta.env.VITE_API_URL || window.location.origin;

export function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [simulatorRunning, setSimulatorRunning] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [attackLoading, setAttackLoading] = useState<AttackType | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedTxn?.id ?? null;

  const refreshSummary = useCallback(async () => {
    try {
      const data = await fetchAnalyticsSummary();
      setSummary(data);
    } catch (err) {
      console.error('Failed to refresh analytics summary:', err);
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    try {
      const [txns, accs, analytics, simStatus] = await Promise.all([
        fetchTransactions(),
        fetchAccounts(),
        fetchAnalyticsSummary(),
        fetchSimulatorStatus(),
      ]);

      setTransactions(txns);
      setAccounts(accs);
      setSummary(analytics);
      setSimulatorRunning(simStatus.running);

      const initialFocus =
        txns.find((t) => t.status === 'BLOCKED') ?? txns[0] ?? null;
      setSelectedTxn(initialFocus);
      setErrorBanner(null);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to connect to SentinelPay backend';
      setErrorBanner(msg);
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    const socket: Socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      setSocketConnected(true);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('txn:new', (newTxn: Transaction) => {
      setTransactions((prev) => {
        if (prev.some((t) => t.id === newTxn.id)) return prev;
        return [newTxn, ...prev].slice(0, 120);
      });

      if (newTxn.status === 'BLOCKED' || !selectedIdRef.current) {
        setSelectedTxn(newTxn);
      }

      void refreshSummary();
    });

    socket.on(
      'alert:resolved',
      (payload: { transaction: Transaction }) => {
        const updatedTxn = payload.transaction;
        setTransactions((prev) =>
          prev.map((t) => (t.id === updatedTxn.id ? updatedTxn : t))
        );
        if (selectedIdRef.current === updatedTxn.id) {
          setSelectedTxn(updatedTxn);
        }
        void refreshSummary();
      }
    );

    return () => {
      socket.disconnect();
    };
  }, [refreshSummary]);

  const handleToggleSimulator = async () => {
    try {
      const res = await toggleSimulator();
      setSimulatorRunning(res.running);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to toggle simulator'
      );
    }
  };

  const handleTriggerAttack = async (
    type: Exclude<AttackType, 'MANUAL_CUSTOM'>
  ) => {
    setAttackLoading(type);
    try {
      const res = await triggerAttack(type);
      const latest = res.transactions[res.transactions.length - 1];
      if (latest) {
        setSelectedTxn(latest);
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to trigger attack simulation'
      );
    } finally {
      setAttackLoading(null);
    }
  };

  const handleCustomSubmit = async (payload: {
    accountId: string;
    amount: number;
    city: string;
    merchant: string;
    newDevice: boolean;
    paymentMethod: PaymentMethod;
  }) => {
    setAttackLoading('MANUAL_CUSTOM');
    try {
      const res = await triggerAttack('MANUAL_CUSTOM', payload);
      const latest = res.transactions[0];
      if (latest) {
        setSelectedTxn(latest);
      }
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to evaluate custom transaction'
      );
    } finally {
      setAttackLoading(null);
    }
  };

  const handleResolveAlert = async (
    alertId: string,
    analystStatus: Exclude<AnalystStatus, 'PENDING'>
  ) => {
    try {
      await resolveFraudAlert(alertId, analystStatus);
      await refreshSummary();
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Failed to resolve fraud alert'
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <TopCommandBar
        socketConnected={socketConnected}
        simulatorRunning={simulatorRunning}
        onToggleSimulator={handleToggleSimulator}
        onTriggerAttack={handleTriggerAttack}
        onOpenCustomModal={() => setCustomModalOpen(true)}
        attackLoading={attackLoading}
      />

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 lg:px-6">
        {errorBanner && (
          <div className="flex items-center justify-between rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="font-mono text-[11px] underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <KpiBentoGrid summary={summary} />

        {/* Main Split Workspace: 65% Stream / 35% XAI Inspector */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-[65%_minmax(0,1fr)]">
          <TransactionStream
            transactions={transactions}
            selectedId={selectedTxn?.id ?? null}
            onSelect={setSelectedTxn}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />

          <XaiInspector
            transaction={selectedTxn}
            onResolveAlert={handleResolveAlert}
          />
        </section>

        <AnalyticsRow summary={summary} />
      </main>

      <CustomTxnModal
        open={customModalOpen}
        accounts={accounts}
        onClose={() => setCustomModalOpen(false)}
        onSubmit={handleCustomSubmit}
      />
    </div>
  );
}

export default App;
