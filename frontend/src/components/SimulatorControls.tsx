import {
  CheckCircle2,
  CreditCard,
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
  onClearFeed,
}: SimulatorControlsProps) {
  return (
    <section className="rounded-xl border border-slate-800/90 bg-[#0D1424] p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold tracking-wide text-slate-100">
              Live Demo Attack Simulator
            </h2>
          </div>

          <button
            type="button"
            onClick={onToggleAutoStream}
            role="switch"
            aria-checked={autoStream}
            className={`inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
              autoStream
                ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200 shadow-glow'
                : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-600'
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
          <span className="text-xs text-slate-500">
            {autoStream ? 'Streaming 1 tx / 1.5s' : 'Paused — trigger scenarios manually'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSimulateNormal}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-all hover:bg-emerald-500/25 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {activeScenario === 'normal' ? 'Simulating...' : 'Simulate Normal Tx'}
          </button>

          <button
            type="button"
            onClick={onSimulateImpossibleTravel}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-gradient-to-r from-amber-500/20 to-red-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-all hover:from-amber-500/30 hover:to-red-500/30 disabled:cursor-not-allowed disabled:opacity-50"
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/50 bg-orange-500/15 px-3 py-1.5 text-xs font-semibold text-orange-200 transition-all hover:bg-orange-500/25 disabled:cursor-not-allowed disabled:opacity-50"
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/60 bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-200 transition-all hover:bg-red-500/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShieldOff className="h-3.5 w-3.5 text-red-400" />
            {activeScenario === 'account_takeover'
              ? 'Triggering ATO...'
              : 'Simulate Account Takeover'}
          </button>

          <button
            type="button"
            onClick={onClearFeed}
            title="Clear local dashboard feed"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:border-slate-600 hover:text-slate-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>
    </section>
  );
}
