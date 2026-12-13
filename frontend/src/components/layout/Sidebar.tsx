import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  LayoutDashboard,
  ScanSearch,
  Settings,
  Shield,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { ModelMetrics, NavSection } from '../../types';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreviewedAlertsCount: number;
  metrics: ModelMetrics | null;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'fraud-detection', label: 'Fraud Detection', icon: ScanSearch },
  { id: 'attack-simulator', label: 'Attack Simulator', icon: FlaskConical },
  { id: 'ai-investigation', label: 'AI Investigation', icon: ShieldAlert },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreviewedAlertsCount,
  metrics,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-800/80 bg-[#0B101B] transition-all duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } ${collapsed ? 'md:w-[72px]' : 'md:w-64'} w-64`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-3.5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-600/30">
              <Shield className="h-5 w-5" />
            </div>
            {(!collapsed || mobileOpen) && (
              <div className="min-w-0">
                <div className="truncate text-sm font-bold tracking-tight text-white">
                  SentinelPay AI
                </div>
                <div className="truncate text-[11px] font-medium text-slate-400">
                  Enterprise Risk Suite
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-slate-200 md:inline-flex"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-slate-200 md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-2.5 py-4" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            const showAlertBadge =
              item.id === 'ai-investigation' && unreviewedAlertsCount > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                title={collapsed ? item.label : undefined}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 ring-1 ring-inset ring-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 overflow-hidden">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-blue-400'
                        : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  {(!collapsed || mobileOpen) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </span>

                {(!collapsed || mobileOpen) && showAlertBadge && (
                  <span className="rounded-full bg-red-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-400">
                    {unreviewedAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Model Health Footer */}
        {(!collapsed || mobileOpen) && (
          <div className="border-t border-slate-800/80 p-3.5">
            <div className="rounded-lg border border-slate-800 bg-[#11192A] p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-400">ML Engine</span>
                <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Active
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  XGBoost + SHAP
                </span>
                <span className="font-mono text-xs text-blue-400">
                  {metrics ? `${(metrics.roc_auc * 100).toFixed(2)}% AUC` : '--'}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {metrics?.gemini_enabled
                  ? 'Gemini 2.5 Flash Connected'
                  : 'SAR Fallback Ready'}
              </div>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
