import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ImagePlus, Loader2, ShieldAlert, X } from 'lucide-react';
import { checkScam, imageToBase64 } from '../api';
import { LANGUAGES } from '../languages';
import type { Language, ScamCheckResult } from '../types';

const EXAMPLES = [
  {
    label: 'Fake KYC text',
    text: 'Dear customer, your bank account will be blocked today. Update your KYC immediately at http://bit.ly/kyc-up-now and share the OTP you receive.',
  },
  {
    label: 'Refund collect request',
    text: 'Congratulations! A refund of ₹4,999 is pending. Approve the UPI collect request and enter your PIN to receive the money.',
  },
  {
    label: 'Digital arrest call',
    text: 'CBI officer here. A parcel in your name contains illegal items. Stay on the video call and transfer funds to verify your innocence.',
  },
  {
    label: 'Genuine bank alert',
    text: 'Rs 450 debited from A/c XX1234 at Big Bazaar on 12-Dec. Avl bal Rs 12,300. Not you? Call the number on your card.',
  },
];

const VERDICT = {
  SCAM: {
    title: 'This looks like a scam',
    tone: 'border-rose-400/40 bg-rose-500/10 text-rose-200',
    bar: 'bg-rose-400',
    Icon: ShieldAlert,
  },
  SUSPICIOUS: {
    title: 'This looks suspicious',
    tone: 'border-amber-300/40 bg-amber-400/10 text-amber-100',
    bar: 'bg-amber-300',
    Icon: AlertTriangle,
  },
  LIKELY_SAFE: {
    title: 'No scam signs found',
    tone: 'border-emerald-300/40 bg-emerald-400/10 text-emerald-100',
    bar: 'bg-emerald-300',
    Icon: CheckCircle2,
  },
} as const;

export function ScamChecker({ geminiEnabled }: { geminiEnabled: boolean }) {
  const [text, setText] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [image, setImage] = useState<{ base64: string; previewUrl: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScamCheckResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.previewUrl);
  }, [image]);

  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    try {
      const prepared = await imageToBase64(file);
      setImage({ base64: prepared.base64, previewUrl: prepared.previewUrl });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'That file could not be opened. Use a PNG, JPEG or WebP screenshot.',
      );
    }
  }

  async function runCheck() {
    setLoading(true);
    setError(null);
    try {
      const data = await checkScam({
        text: text.trim() || undefined,
        image_base64: image?.base64,
        image_mime: image ? 'image/jpeg' : undefined,
        language,
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  }

  const canCheck = (text.trim().length > 1 || image !== null) && !loading;
  const v = result ? VERDICT[result.verdict] : null;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="soc-card p-5" aria-labelledby="scam-input-title">
        <h2 id="scam-input-title" className="font-display text-xl font-semibold text-white">
          Got a message that feels off?
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Paste it or upload a screenshot. You'll get a plain answer and what to do next.
        </p>

        <label htmlFor="scam-text" className="mt-4 block text-sm font-medium text-slate-200">
          Message text
        </label>
        <textarea
          id="scam-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={4000}
          rows={6}
          placeholder="Paste an SMS, WhatsApp message or payment request here"
          className="mt-1.5 w-full resize-y rounded-xl border border-white/10 bg-[#0D1220] p-3 text-sm text-slate-100 placeholder:text-slate-500"
        />

        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Try an example">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => {
                setText(ex.text);
                setResult(null);
                setError(null);
              }}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300 hover:border-cyan-400/50 hover:text-white"
            >
              {ex.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <span className="block text-sm font-medium text-slate-200">Screenshot</span>
          {image ? (
            <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-white/10 bg-[#0D1220] p-2">
              <img src={image.previewUrl} alt="Your uploaded screenshot" className="h-16 w-16 rounded-lg object-cover" />
              <p className="flex-1 text-sm text-slate-300">Screenshot ready to check</p>
              <button
                type="button"
                onClick={() => setImage(null)}
                aria-label="Remove screenshot"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFile(e.dataTransfer.files[0]);
              }}
              className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 px-4 py-5 text-sm text-slate-400 hover:border-cyan-400/50 hover:text-slate-200"
            >
              <ImagePlus className="h-5 w-5" />
              Drop a screenshot here or choose a file
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
          {!geminiEnabled && (
            <p className="mt-1.5 text-xs text-amber-200/80">
              Screenshot checks need the Gemini analyst, which is off in this demo. Pasted text still works.
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="scam-lang" className="block text-sm font-medium text-slate-200">
              Reply in
            </label>
            <select
              id="scam-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="mt-1.5 rounded-xl border border-white/10 bg-[#0D1220] px-3 py-2 text-sm text-slate-100"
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
            disabled={!canCheck}
            onClick={() => void runCheck()}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-[#0D1220] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Checking…' : 'Check this message'}
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">
            {error}
          </p>
        )}
      </section>

      <section aria-live="polite" aria-label="Scam check result">
        {!result && !loading && (
          <div className="soc-card flex h-full min-h-[280px] flex-col items-center justify-center p-8 text-center">
            <ShieldAlert className="h-9 w-9 text-slate-500" />
            <h3 className="mt-3 font-display text-lg font-semibold text-slate-200">Your result will show here</h3>
            <p className="mt-1 max-w-xs text-sm text-slate-500">
              Try one of the examples to see how it works, including a real bank alert that is safe.
            </p>
          </div>
        )}
        {loading && (
          <div className="soc-card flex h-full min-h-[280px] items-center justify-center p-8 text-sm text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Reading the message…
          </div>
        )}
        {result && v && !loading && (
          <div ref={resultRef} tabIndex={-1} className="soc-card p-5 outline-none">
            <div className={`flex items-start gap-3 rounded-xl border p-4 ${v.tone}`}>
              <v.Icon className="mt-0.5 h-6 w-6 shrink-0" />
              <div>
                <h3 className="font-display text-xl font-semibold">{v.title}</h3>
                <p className="mt-0.5 text-sm opacity-90">{result.scam_type}</p>
              </div>
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-xs text-slate-400">
                <span>How sure we are</span>
                <span className="num">{Math.round(result.confidence * 100)}%</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className={`h-full rounded-full ${v.bar}`} style={{ width: `${Math.round(result.confidence * 100)}%` }} />
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-200">{result.explanation}</p>

            <h4 className="mt-5 text-sm font-semibold text-white">What gave it away</h4>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-300">
              {result.red_flags.map((f) => (
                <li key={f} className="flex gap-2">
                  <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-500" />
                  {f}
                </li>
              ))}
            </ul>

            <h4 className="mt-5 text-sm font-semibold text-white">What to do now</h4>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-slate-300 marker:text-slate-500">
              {result.what_to_do.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>

            {result.verdict !== 'LIKELY_SAFE' && (
              <p className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-300">
                Lost money or shared an OTP? Call <strong className="text-white">1930</strong> right away or
                report at <strong className="text-white">cybercrime.gov.in</strong>. The sooner you report, the better the chance of stopping the transfer.
              </p>
            )}

            <p className="mt-4 text-xs text-slate-500">
              {result.source === 'gemini-2.5-flash'
                ? `Checked by Gemini${result.analyzed_image ? ' (read your screenshot)' : ''}`
                : 'Checked by built-in rules. Gemini adds screenshots and replies in your language.'}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
