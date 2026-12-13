import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Loader2, MessageSquareText, Send } from 'lucide-react';
import { askCopilot, writeCustomerAlert } from '../api';
import { LANGUAGES } from '../languages';
import type { AlertResult, ChatTurn, Language, TransactionAnalysis } from '../types';

const SUGGESTIONS = ['Why was this flagged?', 'Could this be legitimate?', 'What should I do next?'];

export function CopilotPanel({ transaction }: { transaction: TransactionAnalysis | null }) {
  const [tab, setTab] = useState<'ask' | 'alert'>('ask');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>('hi');
  const [alert, setAlert] = useState<AlertResult | null>(null);
  const [copied, setCopied] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const txId = transaction?.transaction_id;

  // A new payment is a new conversation.
  useEffect(() => {
    setTurns([]);
    setAlert(null);
    setError(null);
  }, [txId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [turns, busy]);

  if (!transaction) {
    return (
      <section className="soc-card p-5">
        <h3 className="font-display text-lg font-semibold text-slate-200">Ask about a payment</h3>
        <p className="mt-1 text-sm text-slate-500">
          Pick a payment from the feed to ask questions or write the message the customer will see.
        </p>
      </section>
    );
  }

  async function ask(q: string) {
    const trimmed = q.trim();
    if (!trimmed || !transaction || busy) return;
    const history = turns.slice(-6);
    setTurns((t) => [...t, { role: 'analyst', text: trimmed }]);
    setQuestion('');
    setBusy(true);
    setError(null);
    try {
      const res = await askCopilot({
        transaction: {
          transaction_id: transaction.transaction_id,
          status: transaction.status,
          risk_percentage: transaction.risk_percentage,
          features: transaction.features,
          top_shap_factors: transaction.top_shap_factors,
          analyst_summary: transaction.ai_analyst.summary,
          customer_name: transaction.customer_name,
          merchant: transaction.merchant,
          location: transaction.location,
        },
        question: trimmed,
        history,
        language: 'en',
      });
      setTurns((t) => [...t, { role: 'copilot', text: res.answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The copilot could not answer. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function makeAlert() {
    if (!transaction) return;
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      setAlert(
        await writeCustomerAlert({
          status: transaction.status,
          amount: transaction.features.amount,
          merchant: transaction.merchant,
          reasons: transaction.top_shap_factors.slice(0, 3).map((s) => s.label),
          language,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The message could not be written. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!alert) return;
    try {
      await navigator.clipboard.writeText(alert.message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Copy was blocked by the browser. Select the text and copy it manually.');
    }
  }

  const tabBtn = (id: 'ask' | 'alert', label: string) => (
    <button
      type="button"
      role="tab"
      id={`copilot-tab-${id}`}
      aria-selected={tab === id}
      aria-controls={`copilot-panel-${id}`}
      onClick={() => setTab(id)}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
        tab === id ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-slate-200'
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="soc-card p-4" aria-label="Payment copilot">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
          <MessageSquareText className="h-4 w-4 text-cyan-300" />
          Copilot
        </h3>
        <div role="tablist" aria-label="Copilot tools" className="flex gap-1">
          {tabBtn('ask', 'Ask')}
          {tabBtn('alert', 'Customer message')}
        </div>
      </div>

      {tab === 'ask' ? (
        <div id="copilot-panel-ask" role="tabpanel" aria-labelledby="copilot-tab-ask" className="mt-3">
          <div className="max-h-56 space-y-2 overflow-y-auto pr-1" aria-live="polite">
            {turns.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => void ask(s)}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300 hover:border-cyan-400/50 hover:text-white"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {turns.map((t, i) => (
              <p
                key={`${t.role}-${i}`}
                className={`rounded-xl px-3 py-2 text-sm leading-relaxed ${
                  t.role === 'analyst' ? 'ml-6 bg-cyan-500/15 text-slate-100' : 'mr-6 bg-white/[0.05] text-slate-200'
                }`}
              >
                {t.text}
              </p>
            ))}
            {busy && (
              <p className="flex items-center gap-2 px-1 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Looking at the payment…
              </p>
            )}
            <div ref={endRef} />
          </div>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void ask(question);
            }}
          >
            <label htmlFor="copilot-q" className="sr-only">
              Ask a question about this payment
            </label>
            <input
              id="copilot-q"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              maxLength={400}
              placeholder="Ask about this payment"
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0D1220] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={busy || question.trim().length < 2}
              aria-label="Send question"
              className="rounded-xl bg-cyan-400 px-3 text-[#0D1220] hover:bg-cyan-300 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <div id="copilot-panel-alert" role="tabpanel" aria-labelledby="copilot-tab-alert" className="mt-3">
          <p className="text-sm text-slate-400">
            Write the notification this customer sees for a <strong className="text-slate-200">{transaction.status.toLowerCase()}</strong>{' '}
            payment, in their language.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="alert-lang" className="block text-xs text-slate-400">
                Language
              </label>
              <select
                id="alert-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="mt-1 rounded-xl border border-white/10 bg-[#0D1220] px-3 py-2 text-sm text-slate-100"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.native} ({l.label})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => void makeAlert()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-semibold text-[#0D1220] hover:bg-cyan-300 disabled:opacity-40"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Write message
            </button>
          </div>

          {alert && (
            <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <p lang={alert.language} className="text-sm leading-relaxed text-slate-100">
                {alert.message}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  {alert.source === 'gemini-2.5-flash'
                    ? 'Written by Gemini'
                    : 'Standard template. Gemini writes it in any of the 7 languages.'}
                </p>
                <button
                  type="button"
                  onClick={() => void copy()}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-slate-300 hover:bg-white/10"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-2.5 text-sm text-rose-200">
          {error}
        </p>
      )}
    </section>
  );
}
