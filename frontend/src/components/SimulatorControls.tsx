import {
  CheckCircle2,
  CreditCard,
  FlaskConical,
  PlaneTakeoff,
  Radio,
  ShieldOff,
  Trash2,
  Zap,
} from 'lucide-react';
import type { SimulationScenario } from '../types';

interface SimulatorControlsProps {
  autoStream: boolean;
  onToggleAutoStream: () => void;
  isSimulating: boolean;
  activeScenario: SimulationScenario | null;
  onSimulateNormal: () => void;
  onSimulateImpossibleTravel: () => void;
  onSimulateCardTestingBurst: () => void;
  onSimulateAccountTakeover: () => void;
  onOpenCustomModal: () => void;
  onClearFeed: () => void;
}

export function SimulatorControls({
  autoStream,
  onToggleAutoStream,
  isSimulating,
  activeScenario,
  onSimulateNormal,
  onSimulateImpossibleTravel,
  onSimulateCardTestingBurst,
  onSimulateAccountTakeover,
  onOpenCustomModal,
  onClearFeed,
}: SimulatorControlsProps) {
  return (
    <section className="soc-card p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-cyan-500/15 p-1.5 text-cyan-400">
              <Zap className="h-3.5 w-3.5" />
            </div>
            <h2 className="text-sm font-semibold tracking-wide text-slate-100">
              Live Attack Simulator
            </h2>
          </div>

          <button
            type="button"
            onClick={onToggleAutoStream}
            role="switch"
            aria-checked={autoStream}
            className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
              autoStream
                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 shadow-glow'
                : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20'
            }`}
          >
            <Radio
              className={`h-3.5 w-3.5 ${
                autoStream ? 'animate-pulse text-cyan-400' : 'text-slate-500'
              }`}
            />
            <span>Auto-Stream Traffic</span>
            <span
              className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                autoStream ? 'bg-cyan-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`h-3 w-3 rounded-full bg-white transition-transform ${
                  autoStream ? 'translate-x-3' : 'translate-x-0'
                }`}
              />
            </span>
          </button>

          <span className="text-xs text-slate-400">
            {autoStream ? 'Live stream · 1 tx / 1.5s' : 'Standby — trigger scenarios or stream live'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSimulateNormal}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-all hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {activeScenario === 'normal' ? 'Simulating...' : 'Simulate Normal Tx'}
          </button>

          <button
            type="button"
            onClick={onSimulateImpossibleTravel}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/45 bg-gradient-to-r from-amber-500/15 to-rose-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-all hover:from-amber-500/25 hover:to-rose-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PlaneTakeoff className="h-3.5 w-3.5 text-amber-400" />
            {activeScenario === 'impossible_travel'
              ? 'Dispatching...'
              : 'Simulate Impossible Travel'}
          </button>

          <button
            type="button"
            onClick={onSimulateCardTestingBurst}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-500/45 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200 transition-all hover:bg-orange-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CreditCard className="h-3.5 w-3.5 text-orange-400" />
            {activeScenario === 'card_testing'
              ? 'Firing 4x Burst...'
              : 'Simulate Card Testing Burst (4x)'}
          </button>

          <button
            type="button"
            onClick={onSimulateAccountTakeover}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-500/18 px-3 py-1.5 text-xs font-semibold text-rose-200 transition-all hover:bg-rose-500/28 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShieldOff className="h-3.5 w-3.5 text-rose-400" />
            {activeScenario === 'account_takeover'
              ? 'Triggering ATO...'
              : 'Simulate Account Takeover'}
          </button>

          <button
            type="button"
            onClick={onOpenCustomModal}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition-all hover:bg-indigo-500/25 disabled:opacity-50"
          >
            <FlaskConical className="h-3.5 w-3.5 text-indigo-300" />
            Custom Tx
          </button>

          <button
            type="button"
            onClick={onClearFeed}
            title="Clear local dashboard feed"
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:border-white/20 hover:text-slate-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>
    </section>
  );
}
