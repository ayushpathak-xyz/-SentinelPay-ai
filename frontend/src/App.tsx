import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { analyzeCustomTransaction, fetchMetrics, simulateScenario } from './api';
import { CustomTxModal } from './components/CustomTxModal';
import { ExplainabilityDrawer } from './components/ExplainabilityDrawer';
import { KpiBar } from './components/KpiBar';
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

  const streamInFlightRef = useRef(false);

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
    if (selectNew) {
      setSelectedId(tx.transaction_id);
    } else {
      setSelectedId((curr) => curr ?? tx.transaction_id);
    }
  }, []);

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
      {/* Top SOC Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#060A14]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 to-indigo-500/20 text-cyan-300 shadow-glow">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                  SentinelPay AI
                </h1>
                <span className="rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  PS14 · HYBRID SOC
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Sub-50ms XGBoost + TreeSHAP Engine &amp; Human-in-the-Loop Gemini SAR Copilot
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Layer 1: XGBoost + TreeSHAP
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] ${
                metrics?.gemini_enabled
                  ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-200'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {metrics?.gemini_enabled
                ? 'Layer 2: Gemini 2.5 Flash Active'
                : 'Layer 2: Gemini + Fallback Ready'}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-4 sm:px-6">
        {errorMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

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
          <div className="xl:col-span-5">
            <ExplainabilityDrawer
              transaction={selectedTransaction}
              analystDecisions={analystDecisions}
              onAnalystDecision={handleAnalystDecision}
            />
          </div>
        </section>

        {/* 5. Real-Time Risk Trend Chart */}
        <RiskTrendChart transactions={transactions} />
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
