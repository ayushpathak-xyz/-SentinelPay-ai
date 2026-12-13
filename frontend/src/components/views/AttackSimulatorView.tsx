import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Eye,
  FlaskConical,
  ListChecks,
  PlaneTakeoff,
  Radio,
  ShieldOff,
} from 'lucide-react';
import { formatINR, formatShortTime } from '../../api';
import type { SimulationScenario, TransactionAnalysis } from '../../types';
import { PredictionBadge, RiskScorePill } from '../ui/Badges';

interface AttackSimulatorViewProps {
  autoStream: boolean;
  onToggleAutoStream: () => void;
  isSimulating: boolean;
  activeScenario: SimulationScenario | null;
  simulatedHistory: TransactionAnalysis[];
  onTriggerScenario: (scenario: SimulationScenario) => Promise<void>;
  onTriggerCardBurst: () => Promise<void>;
  onInspectTransaction: (tx: TransactionAnalysis) => void;
}

const SCENARIO_ROWS: {
  id: SimulationScenario;
  title: string;
  expectedLabel: string;
  description: string;
  buttonLabel: string;
  icon: typeof CheckCircle2;
  accent: string;
}[] = [
  {
    id: 'normal',
    title: 'Routine Local Payment',
    expectedLabel: 'Expected: APPROVED',
    description:
      'Known device, local city merchant, normal ticket size within user historical average.',
    buttonLabel: 'Run Normal Tx',
    icon: CheckCircle2,
    accent: 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25',
  },
  {
    id: 'impossible_travel',
    title: 'Impossible Travel',
    expectedLabel: 'Expected: BLOCKED',
    description:
      'Geo-jump >500 km (e.g., Bhopal → Mumbai) inside an 8-minute window with high spend.',
    buttonLabel: 'Run Impossible Travel',
    icon: PlaneTakeoff,
    accent: 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25',
  },
  {
    id: 'card_testing',
    title: 'Card Testing Burst (4x)',
    expectedLabel: 'Expected: BLOCKED',
    description:
      'Fires 4 rapid micro-transactions (₹12–₹99) from an unseen device at high-risk merchants.',
    buttonLabel: 'Run 4x Burst',
    icon: CreditCard,
    accent: 'bg-orange-500/15 text-orange-300 hover:bg-orange-500/25',
  },
  {
    id: 'account_takeover',
    title: 'Account Takeover',
    expectedLabel: 'Expected: BLOCKED',
    description:
      'Unrecognized device + cross-border merchant + 8x–11x spend spike in late-night hours.',
    buttonLabel: 'Run Account Takeover',
    icon: ShieldOff,
    accent: 'bg-red-500/15 text-red-300 hover:bg-red-500/25',
  },
];

export function AttackSimulatorView({
  autoStream,
  onToggleAutoStream,
  isSimulating,
  activeScenario,
  simulatedHistory,
  onTriggerScenario,
  onTriggerCardBurst,
  onInspectTransaction,
}: AttackSimulatorViewProps) {
  const [portion, setPortion] = useState<'launcher' | 'comparison'>('launcher');

  const latestByScenario = new Map<string, TransactionAnalysis>();
  for (const tx of simulatedHistory) {
    if (!latestByScenario.has(tx.scenario_tag)) {
      latestByScenario.set(tx.scenario_tag, tx);
    }
  }

  return (
    <div className="animate-view-enter space-y-7">
      {/* Top Portion Switcher & Auto-Stream Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] pb-5">
        <div className="inline-flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.02] p-1">
          <button
            type="button"
            onClick={() => setPortion('launcher')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 ${
              portion === 'launcher'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Scenario Launcher
          </button>

          <button
            type="button"
            onClick={() => setPortion('comparison')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-200 ${
              portion === 'comparison'
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" />
            Prediction Comparison
            <span className="font-mono text-[11px] opacity-80">
              ({simulatedHistory.length})
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleAutoStream}
          role="switch"
          aria-checked={autoStream}
          className={`inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold transition-all ${
            autoStream
              ? 'bg-blue-600/20 text-blue-200 ring-1 ring-blue-500/40'
              : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.07]'
          }`}
        >
          <Radio
            className={`h-3.5 w-3.5 ${
              autoStream ? 'animate-pulse text-blue-400' : 'text-slate-500'
            }`}
          />
          <span>{autoStream ? 'Auto-Stream On (1.5s)' : 'Auto-Stream Traffic'}</span>
        </button>
      </div>

      {/* Portion 1: Open Scenario Launcher List (No Heavy Box Grid) */}
      {portion === 'launcher' && (
        <section className="animate-panel-fade space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Adversarial &amp; Baseline Scenario Triggers
              </h2>
              <p className="text-xs text-slate-400">
                Each trigger sends a live payload through XGBoost + TreeSHAP + Gemini SAR
              </p>
            </div>
            {simulatedHistory.length > 0 && (
              <button
                type="button"
                onClick={() => setPortion('comparison')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                Compare {simulatedHistory.length} Predictions
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
            {SCENARIO_ROWS.map((item) => {
              const Icon = item.icon;
              const latest = latestByScenario.get(item.id);
              const running = isSimulating && activeScenario === item.id;

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 py-4 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="mt-0.5 rounded-xl bg-white/[0.04] p-2.5 text-slate-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                        <span className="font-mono text-[11px] text-slate-500">
                          {item.expectedLabel}
                        </span>
                      </div>
                      <p className="mt-1 max-w-xl text-xs text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    {latest && (
                      <div className="flex items-center gap-2.5 text-xs">
                        <RiskScorePill scorePct={latest.risk_percentage} />
                        <PredictionBadge status={latest.status} />
                        <span className="font-mono text-[11px] text-emerald-400">
                          {latest.ml_latency_ms.toFixed(1)}ms
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isSimulating}
                      onClick={() =>
                        void (item.id === 'card_testing'
                          ? onTriggerCardBurst()
                          : onTriggerScenario(item.id))
                      }
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition-all disabled:opacity-50 ${item.accent}`}
                    >
                      {running ? 'Running...' : item.buttonLabel}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Portion 2: Prediction Comparison Table */}
      {portion === 'comparison' && (
        <section className="animate-panel-fade space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Simulated Prediction Comparison
              </h2>
              <p className="text-xs text-slate-400">
                Compare model fraud probabilities, latency, and top SHAP drivers across scenarios
              </p>
            </div>
          </div>

          {simulatedHistory.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-400">
              No simulated events yet. Switch to Scenario Launcher to run scenarios.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    <th className="pb-3 pr-4">Scenario / ID</th>
                    <th className="pb-3 pr-4">Route &amp; Amount</th>
                    <th className="pb-3 pr-4">Top SHAP Risk Driver</th>
                    <th className="pb-3 pr-4 text-center">Probability</th>
                    <th className="pb-3 pr-4 text-right">ML Latency</th>
                    <th className="pb-3 pr-4">Model Prediction</th>
                    <th className="pb-3 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {simulatedHistory.slice(0, 20).map((tx) => {
                    const topDriver = tx.top_shap_factors[0];
                    return (
                      <tr key={tx.transaction_id} className="hover:bg-white/[0.025]">
                        <td className="py-3.5 pr-4">
                          <div className="font-medium capitalize text-white">
                            {tx.scenario_tag.replace('_', ' ')}
                          </div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {tx.transaction_id} · {formatShortTime(tx.timestamp)}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="font-mono font-semibold text-white">
                            {formatINR(tx.features.amount)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {tx.previous_location} → {tx.location}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          {topDriver ? (
                            <div className="text-[11px]">
                              <span className="text-slate-200">{topDriver.label}</span>{' '}
                              <span className="font-mono text-slate-400">
                                ({topDriver.formatted_value})
                              </span>
                            </div>
                          ) : (
                            '--'
                          )}
                        </td>
                        <td className="py-3.5 pr-4 text-center">
                          <RiskScorePill scorePct={tx.risk_percentage} />
                        </td>
                        <td className="py-3.5 pr-4 text-right font-mono text-emerald-400">
                          {tx.ml_latency_ms.toFixed(2)} ms
                        </td>
                        <td className="py-3.5 pr-4">
                          <PredictionBadge status={tx.status} />
                        </td>
                        <td className="py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => onInspectTransaction(tx)}
                            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[11px] font-medium text-slate-200 hover:border-blue-500/40 hover:text-blue-300"
                          >
                            <Eye className="h-3 w-3" />
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
