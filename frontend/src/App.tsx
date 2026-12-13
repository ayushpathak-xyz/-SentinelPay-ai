import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  analyzeCustomTransaction,
  fetchDashboard,
  fetchHealth,
  fetchMetrics,
  fetchSettings,
  fetchTransactions,
  resetSessionTransactions,
  simulateScenario,
  updateInvestigationStatus,
  updateSettings,
} from './api';
import { Sidebar } from './components/layout/Sidebar';
import { TopNav } from './components/layout/TopNav';
import { AIInvestigationView } from './components/views/AIInvestigationView';
import { AttackSimulatorView } from './components/views/AttackSimulatorView';
import { FraudDetectionView } from './components/views/FraudDetectionView';
import { OverviewView } from './components/views/OverviewView';
import { SettingsView } from './components/views/SettingsView';
import { TransactionsView } from './components/views/TransactionsView';
import type {
  CustomTransactionInput,
  DashboardSummary,
  HealthStatus,
  InvestigationStatus,
  ModelMetrics,
  NavSection,
  SettingsConfig,
  SettingsUpdatePayload,
  SimulationScenario,
  TransactionAnalysis,
} from './types';

function pickAutoStreamScenario(): SimulationScenario {
  const roll = Math.random();
  if (roll < 0.8) return 'normal';
  if (roll < 0.87) return 'impossible_travel';
  if (roll < 0.94) return 'card_testing';
  return 'account_takeover';
}

export function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [transactions, setTransactions] = useState<TransactionAnalysis[]>([]);
  const [settings, setSettings] = useState<SettingsConfig | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);

  const [autoStream, setAutoStream] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeScenario, setActiveScenario] = useState<SimulationScenario | null>(null);
  const [isSeedingBatch, setIsSeedingBatch] = useState(false);

  const streamInFlightRef = useRef(false);

  const refreshAll = useCallback(async () => {
    try {
      const [h, m, d, txs, cfg] = await Promise.all([
        fetchHealth(),
        fetchMetrics(),
        fetchDashboard(),
        fetchTransactions(),
        fetchSettings(),
      ]);
      setHealth(h);
      setMetrics(m);
      setDashboard(d);
      setTransactions(txs);
      setSettings(cfg);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach SentinelPay AI backend at http://localhost:8000',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  const handleAnalyzeTransaction = useCallback(
    async (payload: CustomTransactionInput): Promise<TransactionAnalysis> => {
      const result = await analyzeCustomTransaction(payload);
      setSelectedTxId(result.transaction_id);
      await refreshAll();
      return result;
    },
    [refreshAll],
  );

  const handleSimulateScenario = useCallback(
    async (scenario: SimulationScenario) => {
      setIsSimulating(true);
      setActiveScenario(scenario);
      try {
        const result = await simulateScenario(scenario);
        setSelectedTxId(result.transaction_id);
        await refreshAll();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Simulation failed');
      } finally {
        setIsSimulating(false);
        setActiveScenario(null);
      }
    },
    [refreshAll],
  );

  const handleCardBurst = useCallback(async () => {
    setIsSimulating(true);
    setActiveScenario('card_testing');
    try {
      for (let i = 0; i < 4; i += 1) {
        const result = await simulateScenario('card_testing');
        if (i === 3) setSelectedTxId(result.transaction_id);
      }
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Card testing burst failed');
    } finally {
      setIsSimulating(false);
      setActiveScenario(null);
    }
  }, [refreshAll]);

  const handleRunSampleBatch = useCallback(async () => {
    setIsSeedingBatch(true);
    try {
      const batch: SimulationScenario[] = [
        'normal',
        'normal',
        'impossible_travel',
        'normal',
        'card_testing',
        'account_takeover',
      ];
      for (const scenario of batch) {
        await simulateScenario(scenario);
      }
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sample batch failed');
    } finally {
      setIsSeedingBatch(false);
    }
  }, [refreshAll]);

  const handleUpdateInvestigation = useCallback(
    async (txId: string, status: InvestigationStatus, note?: string) => {
      await updateInvestigationStatus(txId, status, note);
      await refreshAll();
    },
    [refreshAll],
  );

  const handleSaveSettings = useCallback(
    async (payload: SettingsUpdatePayload) => {
      const updated = await updateSettings(payload);
      setSettings(updated);
      await refreshAll();
    },
    [refreshAll],
  );

  const handleResetSession = useCallback(async () => {
    setAutoStream(false);
    await resetSessionTransactions();
    setSelectedTxId(null);
    await refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (!autoStream) return;
    const timer = window.setInterval(async () => {
      if (streamInFlightRef.current) return;
      streamInFlightRef.current = true;
      try {
        await simulateScenario(pickAutoStreamScenario());
        await refreshAll();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Auto-stream error');
      } finally {
        streamInFlightRef.current = false;
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [autoStream, refreshAll]);

  const unreviewedAlerts = useMemo(
    () =>
      transactions.filter(
        (t) => t.status !== 'APPROVED' && t.investigation_status === 'UNREVIEWED',
      ),
    [transactions],
  );

  const openInvestigationForTx = useCallback((tx: TransactionAnalysis) => {
    setSelectedTxId(tx.transaction_id);
    setActiveSection('ai-investigation');
  }, []);

  return (
    <div className="min-h-screen bg-[#090D16] text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        unreviewedAlertsCount={unreviewedAlerts.length}
        metrics={metrics}
      />

      <div
        className={`flex min-h-screen flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'md:pl-[72px]' : 'md:pl-64'
        }`}
      >
        <TopNav
          activeSection={activeSection}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={() => setActiveSection('transactions')}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          health={health}
          avgLatencyMs={metrics?.avg_inference_latency_ms ?? 0}
          alerts={unreviewedAlerts}
          onInspectAlert={openInvestigationForTx}
        />

        <main className="mx-auto w-full max-w-[1480px] flex-1 p-4 sm:p-6">
          {activeSection === 'overview' && (
            <OverviewView
              dashboard={dashboard}
              metrics={metrics}
              loading={loading}
              error={error}
              isSeeding={isSeedingBatch}
              onRetry={() => void refreshAll()}
              onRunSampleBatch={() => void handleRunSampleBatch()}
              onInspectTransaction={openInvestigationForTx}
              onNavigateTransactions={() => setActiveSection('transactions')}
            />
          )}

          {activeSection === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              loading={loading}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onUpdateInvestigation={handleUpdateInvestigation}
              onInspectTransaction={openInvestigationForTx}
            />
          )}

          {activeSection === 'fraud-detection' && (
            <FraudDetectionView
              onAnalyze={handleAnalyzeTransaction}
              onOpenInvestigation={openInvestigationForTx}
            />
          )}

          {activeSection === 'attack-simulator' && (
            <AttackSimulatorView
              autoStream={autoStream}
              onToggleAutoStream={() => setAutoStream((prev) => !prev)}
              isSimulating={isSimulating}
              activeScenario={activeScenario}
              simulatedHistory={transactions}
              onTriggerScenario={handleSimulateScenario}
              onTriggerCardBurst={handleCardBurst}
              onInspectTransaction={openInvestigationForTx}
            />
          )}

          {activeSection === 'ai-investigation' && (
            <AIInvestigationView
              transactions={transactions}
              selectedTxId={selectedTxId}
              onSelectTx={setSelectedTxId}
              onUpdateInvestigation={handleUpdateInvestigation}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onResetSession={handleResetSession}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
