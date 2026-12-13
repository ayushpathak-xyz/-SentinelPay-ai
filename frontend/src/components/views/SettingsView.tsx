import { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, RotateCcw, Save, Sliders } from 'lucide-react';
import type { SettingsConfig, SettingsUpdatePayload } from '../../types';

interface SettingsViewProps {
  settings: SettingsConfig | null;
  onSaveSettings: (payload: SettingsUpdatePayload) => Promise<void>;
  onResetSession: () => Promise<void>;
}

export function SettingsView({
  settings,
  onSaveSettings,
  onResetSession,
}: SettingsViewProps) {
  const [challengeThreshold, setChallengeThreshold] = useState(0.35);
  const [highRiskThreshold, setHighRiskThreshold] = useState(0.65);
  const [autoTriggerAi, setAutoTriggerAi] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings) return;
    setChallengeThreshold(settings.challenge_threshold);
    setHighRiskThreshold(settings.high_risk_threshold);
    setAutoTriggerAi(settings.auto_trigger_ai);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);
    if (challengeThreshold >= highRiskThreshold) {
      setError('Step-Up 2FA threshold must be lower than High-Risk AI threshold.');
      return;
    }
    setSaving(true);
    try {
      await onSaveSettings({
        challenge_threshold: challengeThreshold,
        high_risk_threshold: highRiskThreshold,
        auto_trigger_ai: autoTriggerAi,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Scoring Policy Configuration */}
      <section className="fs-card p-5 lg:col-span-7">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3.5">
          <div className="rounded-lg bg-blue-500/15 p-2 text-blue-400">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">
              Risk Thresholds &amp; AI Routing Policy
            </h2>
            <p className="text-xs text-slate-400">
              Live parameters governing Layer 1 decisions and Layer 2 Gemini invocation
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5 text-xs">
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="challenge-range" className="font-medium text-slate-200">
                Step-Up 2FA Challenge Threshold
              </label>
              <span className="font-mono font-semibold text-amber-400">
                {Math.round(challengeThreshold * 100)}% ({challengeThreshold.toFixed(2)})
              </span>
            </div>
            <input
              id="challenge-range"
              type="range"
              min={0.15}
              max={0.55}
              step={0.05}
              value={challengeThreshold}
              onChange={(e) => setChallengeThreshold(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Transactions at or above this score trigger a biometric 2FA step-up challenge.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="highrisk-range" className="font-medium text-slate-200">
                High-Risk Block &amp; Gemini SAR Trigger Threshold
              </label>
              <span className="font-mono font-semibold text-red-400">
                {Math.round(highRiskThreshold * 100)}% ({highRiskThreshold.toFixed(2)})
              </span>
            </div>
            <input
              id="highrisk-range"
              type="range"
              min={0.5}
              max={0.9}
              step={0.05}
              value={highRiskThreshold}
              onChange={(e) => setHighRiskThreshold(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Transactions at or above this threshold trigger asynchronous Layer 2 SAR analysis.
            </p>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#141D2F]/60 p-3.5">
            <div>
              <div className="font-medium text-slate-200">
                Auto-Trigger Layer 2 AI Analyst
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                Generate plain-English SAR narratives automatically on high-risk alerts
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoTriggerAi}
              onChange={(e) => setAutoTriggerAi(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-900 accent-blue-600"
            />
          </label>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-red-300">
              {error}
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Scoring thresholds saved to backend engine.</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => void onResetSession()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#141D2F] px-3.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-red-500/40 hover:text-red-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Session History
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Policy'}
            </button>
          </div>
        </form>
      </section>

      {/* Model Diagnostics */}
      <section className="fs-card p-5 lg:col-span-5">
        <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3.5">
          <div className="rounded-lg bg-emerald-500/15 p-2 text-emerald-400">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">
              ML &amp; AI Engine Diagnostics
            </h2>
            <p className="text-xs text-slate-400">Live model evaluation telemetry</p>
          </div>
        </div>

        <dl className="mt-4 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
            <dt className="text-slate-400">Layer 1 Classifier</dt>
            <dd className="font-medium text-slate-100">
              {settings?.model_name ?? 'XGBoost Classifier + TreeSHAP'}
            </dd>
          </div>
          <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
            <dt className="text-slate-400">ROC-AUC Score</dt>
            <dd className="font-mono font-semibold text-blue-400">
              {settings ? `${(settings.roc_auc * 100).toFixed(2)}%` : '--'}
            </dd>
          </div>
          <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
            <dt className="text-slate-400">Precision / Recall / F1</dt>
            <dd className="font-mono text-slate-200">
              {settings
                ? `${(settings.precision * 100).toFixed(1)}% · ${(settings.recall * 100).toFixed(1)}% · ${(settings.f1_score * 100).toFixed(1)}%`
                : '--'}
            </dd>
          </div>
          <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
            <dt className="text-slate-400">Training Corpus</dt>
            <dd className="font-mono text-slate-200">
              {settings ? `${settings.dataset_size.toLocaleString('en-IN')} rows` : '--'}
            </dd>
          </div>
          <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
            <dt className="text-slate-400">Layer 2 AI Analyst</dt>
            <dd className="font-mono text-slate-200">
              {settings?.gemini_model ?? 'gemini-2.5-flash'} (
              {settings?.gemini_enabled ? 'API Key Active' : 'Fallback Active'})
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
