import {
  CheckCircle2,
  CreditCard,
  Eye,
  FlaskConical,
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

const SCENARIO_CARDS: {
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
    buttonLabel: 'Simulate Normal Tx',
    icon: CheckCircle2,
    accent: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20',
  },
  {
    id: 'impossible_travel',
    title: 'Impossible Travel',
    expectedLabel: 'Expected: BLOCKED',
    description:
      'Geo-jump >500 km (e.g., Bhopal → Mumbai) inside an 8-minute window with high spend.',
    buttonLabel: 'Simulate Impossible Travel',
    icon: PlaneTakeoff,
    accent: 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20',
  },
  {
    id: 'card_testing',
    title: 'Card Testing Burst (4x)',
    expectedLabel: 'Expected: BLOCKED',
    description:
      'Fires 4 rapid micro-transactions (₹12–₹99) from an unseen device at high-risk digital merchants.',
    buttonLabel: 'Simulate Card Testing Burst',
    icon: CreditCard,
    accent: 'border-orange-500/35 bg-orange-500/10 text-orange-300 hover:bg-orange-500/20',
  },
  {
    id: 'account_takeover',
    title: 'Account Takeover',
    expectedLabel: 'Expected: BLOCKED',
    description:
      'Unrecognized device + cross-border merchant + 8x–11x spend spike in late-night hours.',
    buttonLabel: 'Simulate Account Takeover',
    icon: ShieldOff,
    accent: 'border-red-500/35 bg-red-500/10 text-red-300 hover:bg-red-500/20',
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
  // Latest prediction per scenario for side-by-side comparison
  const latestByScenario = new Map<string, TransactionAnalysis>();
  for (const tx of simulatedHistory) {
    if (!latestByScenario.has(tx.scenario_tag)) {
      latestByScenario.set(tx.scenario_tag, tx);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Stream Banner */}
      <section className="fs-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-blue-500/15 p-2.5 text-blue-400">
            <FlaskConical className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">
              Adversarial Traffic &amp; Scenario Simulator
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Generate synthetic payment scenarios via <code className="text-blue-400">POST /api/simulate/&#123;scenario&#125;</code> and
              compare live XGBoost + TreeSHAP predictions side-by-side.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleAutoStream}
          role="switch"
          aria-checked={autoStream}
          className={`inline-flex shrink-0 items-center gap-2.5 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
            autoStream
              ? 'border-blue-500/50 bg-blue-600/20 text-blue-200'
              : 'border-slate-700 bg-[#141D2F] text-slate-300 hover:border-slate-600'
          }`}
        >
          <Radio
            className={`h-3.5 w-3.5 ${
              autoStream ? 'animate-pulse text-blue-400' : 'text-slate-500'
            }`}
          />
          <span>{autoStream ? 'Auto-Stream On (1.5s)' : 'Auto-Stream Traffic'}</span>
        </button>
      </section>

      {/* Scenario Trigger Cards & Side-by-Side Comparison */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {SCENARIO_CARDS.map((card) => {
          const Icon = card.icon;
          const latest = latestByScenario.get(card.id);
          const running = isSimulating && activeScenario === card.id;

          return (
            <div key={card.id} className="fs-card flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">{card.title}</span>
                  <Icon className="h-4 w-4 text-slate-400" />
                </div>
                <div className="mt-1 font-mono text-[10px] text-slate-400">
                  {card.expectedLabel}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {card.description}
                </p>

                {latest && (
                  <div className="mt-3 rounded-lg border border-slate-800 bg-[#090D16] p-2.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-slate-300">{latest.transaction_id}</span>
                      <RiskScorePill scorePct={latest.risk_percentage} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <PredictionBadge status={latest.status} />
                      <span className="font-mono text-emerald-400">
                        {latest.ml_latency_ms.toFixed(1)} ms
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={isSimulating}
                onClick={() =>
                  void (card.id === 'card_testing'
                    ? onTriggerCardBurst()
                    : onTriggerScenario(card.id))
                }
                className={`mt-4 w-full rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${card.accent}`}
              >
                {running ? 'Running Simulation...' : card.buttonLabel}
              </button>
            </div>
          );
        })}
      </section>

      {/* Model Prediction Comparison Table */}
      <section className="fs-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Simulated Prediction Comparison Log
            </h3>
            <p className="text-xs text-slate-400">
              Compare how Layer 1 ML + SHAP evaluates each injected payload
            </p>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {simulatedHistory.length} simulated events
          </span>
        </div>

        {simulatedHistory.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Trigger any scenario above to populate the side-by-side prediction comparison table.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-800 bg-[#0B101B] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Scenario / ID</th>
                  <th className="px-4 py-2.5">Route &amp; Amount</th>
                  <th className="px-4 py-2.5">Top SHAP Risk Driver</th>
                  <th className="px-4 py-2.5 text-center">Probability</th>
                  <th className="px-4 py-2.5 text-right">ML Latency</th>
                  <th className="px-4 py-2.5">Model Prediction</th>
                  <th className="px-4 py-2.5 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {simulatedHistory.slice(0, 20).map((tx) => {
                  const topDriver = tx.top_shap_factors[0];
                  return (
                    <tr key={tx.transaction_id} className="hover:bg-slate-800/35">
                      <td className="px-4 py-2.5">
                        <div className="font-medium capitalize text-slate-100">
                          {tx.scenario_tag.replace('_', ' ')}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500">
                          {tx.transaction_id} · {formatShortTime(tx.timestamp)}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-mono font-semibold text-slate-100">
                          {formatINR(tx.features.amount)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {tx.previous_location} → {tx.location}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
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
                      <td className="px-4 py-2.5 text-center">
                        <RiskScorePill scorePct={tx.risk_percentage} />
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-emerald-400">
                        {tx.ml_latency_ms.toFixed(2)} ms
                      </td>
                      <td className="px-4 py-2.5">
                        <PredictionBadge status={tx.status} />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onInspectTransaction(tx)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#141D2F] px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-blue-500/50 hover:text-blue-300"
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
    </div>
  );
}
