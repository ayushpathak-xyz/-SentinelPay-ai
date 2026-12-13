import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Menu, Search, ShieldAlert, User } from 'lucide-react';
import { formatINR, formatShortTime } from '../../api';
import type { HealthStatus, NavSection, TransactionAnalysis } from '../../types';

interface TopNavProps {
  activeSection: NavSection;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  onOpenMobileMenu: () => void;
  health: HealthStatus | null;
  avgLatencyMs: number;
  alerts: TransactionAnalysis[];
  onInspectAlert: (tx: TransactionAnalysis) => void;
}

const SECTION_TITLES: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Executive Risk Overview',
    subtitle: 'Real-time payment telemetry, risk distribution, and active fraud exposure',
  },
  transactions: {
    title: 'Transaction Management',
    subtitle: 'Searchable ledger of scored transactions, predictions, and review statuses',
  },
  'fraud-detection': {
    title: 'Fraud Detection Workbench',
    subtitle: 'Live ML scoring endpoint with TreeSHAP feature attribution',
  },
  'attack-simulator': {
    title: 'Attack Simulator',
    subtitle: 'Synthetic fraud scenario injection and prediction comparison',
  },
  'ai-investigation': {
    title: 'AI Investigation Desk',
    subtitle: 'Evidence-based SAR analysis separating model predictions from verified fraud',
  },
  settings: {
    title: 'Platform Settings',
    subtitle: 'Scoring thresholds, AI compliance configuration, and model diagnostics',
  },
};

export function TopNav({
  activeSection,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenMobileMenu,
  health,
  avgLatencyMs,
  alerts,
  onInspectAlert,
}: TopNavProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const menusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const meta = SECTION_TITLES[activeSection];
  const isModelOnline = Boolean(health?.model_loaded);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#090D16]/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg border border-slate-800 bg-[#0F1623] p-2 text-slate-300 hover:text-white md:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-white">{meta.title}</h1>
          <p className="hidden truncate text-xs text-slate-400 md:block">{meta.subtitle}</p>
        </div>
      </div>

      <div ref={menusRef} className="flex items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSearchSubmit();
          }}
          className="relative hidden sm:block"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search TXN ID, customer, merchant..."
            className="w-52 rounded-lg border border-slate-800 bg-[#0F1623] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 outline-none transition-colors focus:border-blue-500/60 lg:w-72"
          />
        </form>

        {/* Model Status Pill */}
        <div
          className={`hidden items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium lg:inline-flex ${
            isModelOnline
              ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
              : 'border-red-500/30 bg-red-500/10 text-red-400'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              isModelOnline ? 'bg-emerald-400' : 'bg-red-400'
            }`}
          />
          <span>{isModelOnline ? 'Model Online' : 'Model Offline'}</span>
          {avgLatencyMs > 0 && (
            <span className="font-mono text-[11px] text-slate-300">
              · {avgLatencyMs.toFixed(1)}ms
            </span>
          )}
        </div>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative rounded-lg border border-slate-800 bg-[#0F1623] p-2 text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
          >
            <Bell className="h-4 w-4" />
            {alerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-bold text-white">
                {alerts.length > 9 ? '9+' : alerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-800 bg-[#0F1623] p-3 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-semibold text-white">
                  Unreviewed Flagged Alerts
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {alerts.length} pending
                </span>
              </div>
              {alerts.length === 0 ? (
                <div className="flex items-center gap-2 py-5 text-xs text-slate-400">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>All flagged transactions have been reviewed.</span>
                </div>
              ) : (
                <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                  {alerts.slice(0, 6).map((alert) => (
                    <button
                      key={alert.transaction_id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onInspectAlert(alert);
                      }}
                      className="flex w-full items-start gap-2.5 rounded-lg border border-slate-800/80 bg-[#141D2F] p-2.5 text-left transition-colors hover:border-blue-500/40"
                    >
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-semibold text-slate-100">
                            {alert.transaction_id}
                          </span>
                          <span className="font-mono text-red-400">
                            {alert.risk_percentage}%
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-slate-400">
                          {alert.customer_name} · {formatINR(alert.features.amount)} ·{' '}
                          {formatShortTime(alert.timestamp)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#0F1623] px-2.5 py-1.5 text-left transition-colors hover:border-slate-700"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-600/20 text-blue-400">
              <User className="h-3.5 w-3.5" />
            </div>
            <div className="hidden leading-tight md:block">
              <div className="text-xs font-medium text-slate-100">Risk Operations</div>
              <div className="text-[10px] text-slate-400">Enterprise SOC</div>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-800 bg-[#0F1623] p-3 text-xs shadow-2xl">
              <div className="font-semibold text-white">Enterprise Risk Lead</div>
              <div className="mt-0.5 text-slate-400">role: compliance_analyst</div>
              <div className="mt-2 border-t border-slate-800 pt-2 text-[11px] text-slate-400">
                AI Copilot:{' '}
                <span className="text-slate-200">
                  {health?.gemini_enabled ? 'Gemini 2.5 Flash' : 'Rule-Based SAR'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
