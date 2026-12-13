import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { analyzeCustomTransaction, fetchMetrics, fetchSar, simulateScenario } from './api';
import { CopilotPanel } from './components/CopilotPanel';
import { CustomTxModal } from './components/CustomTxModal';
import { ExplainabilityDrawer } from './components/ExplainabilityDrawer';
import { KpiBar } from './components/KpiBar';
import { RiskSpectrum } from './components/RiskSpectrum';
import { ScamChecker } from './components/ScamChecker';
import { RiskTrendChart } from './components/RiskTrendChart';
import { SimulatorControls } from './components/SimulatorControls';
import { TransactionFeed } from './components/TransactionFeed';
import type {
  CustomTransactionInput,
  ModelMetrics,
  RecommendedAction,
  SimulationScenario,
  TransactionAnalysis,
  TransactionStatus,
} from './types';

const MAX_FEED_ITEMS = 60;

function pickAutoStreamScenario(): SimulationScenario {
  const roll = Math.random();
  if (roll < 0.82) return 'normal';
  if (roll < 0.89) return 'impossible_travel';
  if (roll < 0.95) return 'card_testing';
  return 'account_takeover';
}

function decisionToStatus(decision: RecommendedAction): TransactionStatus {
  if (decision === 'FREEZE_ACCOUNT') return 'BLOCKED';
  if (decision === 'CHALLENGE_2FA') return '2FA REQUIRED';
  return 'APPROVED';
}

export function App() {
  const [transactions, setTransactions] = useState<TransactionAnalysis[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [autoStream, setAutoStream] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [activeScenario, setActiveScenario] = useState<SimulationScenario | null>(null);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState<boolean>(false);
  const [analystDecisions, setAnalystDecisions] = useState<Record<string, RecommendedAction>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [view, setView] = useState<'console' | 'scam'>('console');

  const streamInFlightRef = useRef(false);
  const overriddenRef = useRef<Set<string>>(new Set());

  // Layer 2 (AI analyst) finishes in the background. Poll until it lands, then merge it in.
  const pollAnalyst = useCallback(async (transactionId: string) => {
    for (let attempt = 0; attempt < 24; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 700));
      try {
        const update = await fetchSar(transactionId);
        if (!update.ready || !update.ai_analyst) continue;
        setTransactions((prev) =>
          prev.map((tx) => {
            if (tx.transaction_id !== transactionId) return tx;
            const keepHuman = overriddenRef.current.has(transactionId);
            return {
              ...tx,
              ai_analyst: update.ai_analyst!,
              status: keepHuman ? tx.status : (update.status ?? tx.status),
              recommended_action: keepHuman
                ? tx.recommended_action
                : (update.recommended_action ?? tx.recommended_action),
            };
          }),
        );
        return;
      } catch {
        return;
      }
    }
  }, []);

  const refreshMetrics = useCallback(async () => {
    try {
      const data = await fetchMetrics();
      setMetrics(data);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to reach SentinelPay backend at http://localhost:8000',
      );
    }
  }, []);

  useEffect(() => {
    void refreshMetrics();
  }, [refreshMetrics]);

  const appendTransaction = useCallback((tx: TransactionAnalysis, selectNew: boolean) => {
    setTransactions((prev) => [tx, ...prev].slice(0, MAX_FEED_ITEMS));
    if (tx.ai_analyst.source === 'pending') void pollAnalyst(tx.transaction_id);
    if (selectNew) {
      setSelectedId(tx.transaction_id);
    } else {
      setSelectedId((curr) => curr ?? tx.transaction_id);
    }
  }, [pollAnalyst]);

  const triggerSingleScenario = useCallback(
    async (scenario: SimulationScenario, selectResult = true) => {
      try {
        setIsSimulating(true);
        setActiveScenario(scenario);
        const result = await simulateScenario(scenario);
        appendTransaction(result, selectResult);
        setErrorMessage(null);
        void refreshMetrics();
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Simulation failed');
      } finally {
        setIsSimulating(false);
        setActiveScenario(null);
      }
    },
    [appendTransaction, refreshMetrics],
  );

  const triggerCardTestingBurst = useCallback(async () => {
    try {
      setIsSimulating(true);
      setActiveScenario('card_testing');
      for (let i = 0; i < 4; i += 1) {
        const result = await simulateScenario('card_testing');
        appendTransaction(result, i === 3);
        if (i < 3) {
          await new Promise((resolve) => setTimeout(resolve, 110));
        }
      }
      setErrorMessage(null);
      void refreshMetrics();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Card testing burst failed');
    } finally {
      setIsSimulating(false);
      setActiveScenario(null);
    }
  }, [appendTransaction, refreshMetrics]);

  const handleCustomAnalyze = useCallback(
    async (payload: CustomTransactionInput) => {
      try {
        setIsSimulating(true);
        const result = await analyzeCustomTransaction(payload);
        appendTransaction(result, true);
        setErrorMessage(null);
        void refreshMetrics();
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Custom analysis failed');
      } finally {
        setIsSimulating(false);
      }
    },
    [appendTransaction, refreshMetrics],
  );

  const handleAnalystDecision = useCallback(
    (transactionId: string, decision: RecommendedAction) => {
      overriddenRef.current.add(transactionId);
      setAnalystDecisions((prev) => ({ ...prev, [transactionId]: decision }));
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.transaction_id === transactionId
            ? { ...tx, status: decisionToStatus(decision), recommended_action: decision }
            : tx,
        ),
      );
    },
    [],
  );

  useEffect(() => {
    if (!autoStream) return;

    const timer = window.setInterval(async () => {
      if (streamInFlightRef.current) return;
      streamInFlightRef.current = true;
      try {
        const scenario = pickAutoStreamScenario();
        const result = await simulateScenario(scenario);
        appendTransaction(result, result.risk_score >= 0.65);
        setErrorMessage(null);
        void refreshMetrics();
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Auto-stream error');
      } finally {
        streamInFlightRef.current = false;
      }
    }, 1500);

    return () => window.clearInterval(timer);
  }, [autoStream, appendTransaction, refreshMetrics]);

  const selectedTransaction = useMemo(
    () => transactions.find((t) => t.transaction_id === selectedId) ?? transactions[0] ?? null,
    [transactions, selectedId],
  );

  const localStats = useMemo(() => {
    let blockedAmount = 0;
    let flaggedCount = 0;
    let latencySum = 0;
    for (const tx of transactions) {
      latencySum += tx.ml_latency_ms;
      if (tx.status !== 'APPROVED') {
        flaggedCount += 1;
        blockedAmount += tx.features.amount;
      }
    }
    const localAvgLatency = transactions.length > 0 ? latencySum / transactions.length : 0;
    return {
      blockedAmount,
      flaggedCount,
      localAvgLatency,
    };
  }, [transactions]);

  const totalScanned = metrics?.total_scanned ?? transactions.length;
  const totalFlagged = metrics?.total_flagged ?? localStats.flaggedCount;
  const avgLatencyMs =
    metrics && metrics.avg_inference_latency_ms > 0
      ? metrics.avg_inference_latency_ms
      : localStats.localAvgLatency;

  return (
    <div className="min-h-screen text-slate-100">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#0D1220]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400 text-[#0D1220]">
              <ShieldCheck className="h-5 w-5" strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="font-display text-lg font-semibold leading-tight text-white">SentinelPay</h1>
              <p className="text-xs text-slate-400">Payment fraud console</p>
            </div>
          </div>

          <nav aria-label="Main" className="order-last flex gap-1 sm:order-none">
            {(
              [
                ['console', 'Live console'],
                ['scam', 'Scam check'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-current={view === id ? 'page' : undefined}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                  view === id ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-300">
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Scoring model online
            </span>
            <span className="inline-flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${metrics?.gemini_enabled ? 'bg-cyan-400' : 'bg-amber-300'}`} />
              {metrics?.gemini_enabled ? 'AI analyst: Gemini' : 'AI analyst: built-in rules'}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1500px] flex-col gap-5 px-4 py-6 sm:px-8">
        {view === 'console' && (
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Catch fraud before the money moves
          </h2>
          <p className="mt-2 max-w-2xl text-base text-slate-400">
            Every payment is scored in milliseconds. Risky ones get an explanation a human can act
            on, and the AI can raise a decision but never lower it.
          </p>
        </div>
        )}

        {metrics && !metrics.gemini_enabled && (
          <div className="rounded-xl border border-amber-300/25 bg-amber-300/[0.07] px-4 py-2.5 text-sm text-amber-100">
            Demo mode: the AI analyst is running on built-in rules. Add a Gemini key to switch on screenshot
            checks, the copilot's full answers and customer messages in 7 languages.
          </div>
        )}

        {errorMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {view === 'scam' ? (
          <ScamChecker geminiEnabled={Boolean(metrics?.gemini_enabled)} />
        ) : (
          <>
        {/* 1. Top KPI Bar */}
        <KpiBar
          totalScanned={totalScanned}
          flaggedCount={totalFlagged}
          fraudBlockedAmount={localStats.blockedAmount}
          avgLatencyMs={avgLatencyMs}
          metrics={metrics}
        />

        {/* 2. Live Demo Attack Simulator Control Panel */}
        <SimulatorControls
          autoStream={autoStream}
          onToggleAutoStream={() => setAutoStream((prev) => !prev)}
          isSimulating={isSimulating}
          activeScenario={activeScenario}
          onSimulateNormal={() => void triggerSingleScenario('normal')}
          onSimulateImpossibleTravel={() => void triggerSingleScenario('impossible_travel')}
          onSimulateCardTestingBurst={() => void triggerCardTestingBurst()}
          onSimulateAccountTakeover={() => void triggerSingleScenario('account_takeover')}
          onOpenCustomModal={() => setIsCustomModalOpen(true)}
          onClearFeed={() => {
            setTransactions([]);
            setSelectedId(null);
            setAnalystDecisions({});
            overriddenRef.current.clear();
          }}
        />

        {/* 3 & 4. Real-Time Transaction Feed + AI Analyst & SHAP Drawer */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <TransactionFeed
              transactions={transactions}
              selectedId={selectedTransaction?.transaction_id ?? null}
              onSelect={(tx) => setSelectedId(tx.transaction_id)}
            />
          </div>
          <div className="flex flex-col gap-4 xl:col-span-5">
            <ExplainabilityDrawer
              transaction={selectedTransaction}
              analystDecisions={analystDecisions}
              onAnalystDecision={handleAnalystDecision}
            />
            <CopilotPanel transaction={selectedTransaction} />
          </div>
        </section>

        <RiskSpectrum
          transactions={transactions}
          selectedId={selectedTransaction?.transaction_id ?? null}
          onSelect={(tx) => setSelectedId(tx.transaction_id)}
        />

        <RiskTrendChart transactions={transactions} />
          </>
        )}
      </main>

      <CustomTxModal
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        onSubmit={handleCustomAnalyze}
        isSubmitting={isSimulating}
      />
    </div>
  );
}

export default App;
