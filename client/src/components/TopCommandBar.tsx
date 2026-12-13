import React from 'react';
import {
  Activity,
  Globe,
  Pause,
  Play,
  Plus,
  ShieldAlert,
  UserX,
  Zap,
} from 'lucide-react';
import { AttackType } from '../types';

interface TopCommandBarProps {
  socketConnected: boolean;
  simulatorRunning: boolean;
  onToggleSimulator: () => void;
  onTriggerAttack: (type: Exclude<AttackType, 'MANUAL_CUSTOM'>) => void;
  onOpenCustomModal: () => void;
  attackLoading: AttackType | null;
}

export const TopCommandBar: React.FC<TopCommandBarProps> = ({
  socketConnected,
  simulatorRunning,
  onToggleSimulator,
  onTriggerAttack,
  onOpenCustomModal,
  attackLoading,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1F2937] bg-[#090D16]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
        {/* Brand + Socket Indicator */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-semibold tracking-tight text-slate-100">
                SentinelPay <span className="text-emerald-400">AI</span>
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium ${
                  socketConnected
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    : 'border-red-500/30 bg-red-500/10 text-red-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
                  }`}
                />
                {socketConnected ? 'WS LIVE' : 'OFFLINE'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Real-Time Fraud Detection &amp; Risk Command Center
            </p>
          </div>
        </div>

        {/* Stream Toggle + 4 Attack Trigger Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSimulator}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              simulatorRunning
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
            }`}
          >
            {simulatorRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause Feed
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Start Live Feed
              </>
            )}
          </button>

          <div className="hidden h-5 w-px bg-[#1F2937] sm:block" />

          <button
            type="button"
            disabled={attackLoading !== null}
            onClick={() => onTriggerAttack('ACCOUNT_TAKEOVER')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-50"
          >
            <UserX className="h-3.5 w-3.5" />
            {attackLoading === 'ACCOUNT_TAKEOVER' ? 'Simulating...' : 'Account Takeover'}
          </button>

          <button
            type="button"
            disabled={attackLoading !== null}
            onClick={() => onTriggerAttack('IMPOSSIBLE_TRAVEL')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20 disabled:opacity-50"
          >
            <Globe className="h-3.5 w-3.5" />
            {attackLoading === 'IMPOSSIBLE_TRAVEL' ? 'Simulating...' : 'Impossible Travel'}
          </button>

          <button
            type="button"
            disabled={attackLoading !== null}
            onClick={() => onTriggerAttack('CARD_TESTING_VELOCITY')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/20 disabled:opacity-50"
          >
            <Zap className="h-3.5 w-3.5" />
            {attackLoading === 'CARD_TESTING_VELOCITY' ? 'Bursting...' : 'Velocity Burst'}
          </button>

          <button
            type="button"
            onClick={onOpenCustomModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-400" />
            Custom Txn
          </button>

          {simulatorRunning && (
            <span className="hidden items-center gap-1 font-mono text-[11px] text-emerald-400 xl:inline-flex">
              <Activity className="h-3.5 w-3.5 animate-pulse" />
              1.8s
            </span>
          )}
        </div>
      </div>
    </header>
  );
};
