import {
  Check,
  Copy,
  Crown,
  ExternalLink,
  KeyRound,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { clearProCode, saveProCode } from '../lib/chatStorage';

const TELEGRAM_URL = 'https://t.me/yizaha09';
const COPY_TEMPLATE =
  "Hi, I'd like a Pro Access Code for the Movie & Series Timeline site.";

interface ProAccessModalProps {
  open: boolean;
  onClose: () => void;
  proActive: boolean;
  accentColor: string;
  onProActivated: (code: string) => void;
  onProRemoved: () => void;
}

export function ProAccessModal({
  open,
  onClose,
  proActive,
  accentColor,
  onProActivated,
  onProRemoved,
}: ProAccessModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [copiedTemplate, setCopiedTemplate] = useState(false);

  useEffect(() => {
    if (!open) {
      setCodeInput('');
      setFeedback(null);
      setCopiedTemplate(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleVerify = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      setFeedback({ tone: 'error', text: 'Please enter your access code.' });
      return;
    }

    setChecking(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed }),
      });

      if (!response.ok) {
        setFeedback({
          tone: 'error',
          text: 'Could not check that code right now. Please try again shortly.',
        });
        return;
      }

      const data = (await response.json()) as { valid?: boolean };
      if (data.valid) {
        saveProCode(trimmed);
        onProActivated(trimmed);
        setFeedback({
          tone: 'ok',
          text: 'Pro Access unlocked! Enjoy unlimited daily chats.',
        });
        setCodeInput('');
      } else {
        setFeedback({
          tone: 'error',
          text: 'That code was not recognized. Please double-check and try again.',
        });
      }
    } catch {
      setFeedback({
        tone: 'error',
        text: 'Could not check that code right now. Please try again shortly.',
      });
    } finally {
      setChecking(false);
    }
  };

  const handleCopyTemplate = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(COPY_TEMPLATE);
      } else {
        const el = document.createElement('textarea');
        el.value = COPY_TEMPLATE;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopiedTemplate(true);
      window.setTimeout(() => setCopiedTemplate(false), 2400);
    } catch {
      // Ignore clipboard failures gracefully.
    }
  };

  const handleRemovePro = () => {
    clearProCode();
    onProRemoved();
    setFeedback({
      tone: 'ok',
      text: 'Pro code cleared from this device.',
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-access-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-white/[0.14] bg-surface-raised shadow-cinematic animate-fade-up"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
              <Crown className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="pro-access-title"
                className="font-display text-lg font-bold text-ink"
              >
                Pro Access
              </h2>
              <p className="text-xs text-ink-secondary">
                {proActive
                  ? 'Unlimited daily guide chats are active on this device.'
                  : 'Remove the daily chat limit with your personal access code.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pro Access dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-white/[0.07] hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {proActive ? (
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-200">
                <Check className="h-4 w-4" />
                <span>Pro Active</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                Ask as many watch-order, recommendation, and spoiler-free lore
                questions as you want every day.
              </p>
              <button
                type="button"
                onClick={handleRemovePro}
                className="mt-3 min-h-[44px] rounded-full border border-white/15 bg-white/[0.05] px-4 text-xs font-medium text-ink hover:bg-white/[0.1]"
              >
                Remove Code from This Device
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerify} className="space-y-3">
              <label
                htmlFor="pro-code-input"
                className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Enter Pro Access Code
              </label>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <div className="relative flex-1">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="pro-code-input"
                    type="text"
                    value={codeInput}
                    onChange={(event) => setCodeInput(event.target.value)}
                    placeholder="Enter your code"
                    autoComplete="off"
                    className="min-h-[44px] w-full rounded-xl border border-white/[0.12] bg-obsidian/70 pl-10 pr-3.5 text-sm uppercase tracking-wider text-ink placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-muted focus:border-white/30 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={checking}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl px-5 text-xs font-semibold text-obsidian transition-opacity hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: accentColor }}
                >
                  {checking ? 'Checking...' : 'Activate'}
                </button>
              </div>
            </form>
          )}

          {feedback && (
            <p
              className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                feedback.tone === 'ok'
                  ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200'
                  : 'border-rose-400/25 bg-rose-400/10 text-rose-200'
              }`}
              role="status"
            >
              {feedback.text}
            </p>
          )}

          {/* Telegram unlock flow */}
          <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-obsidian/55 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Send className="h-3.5 w-3.5 text-sky-400" />
              <span>Need a code?</span>
            </div>

            <a
              href={TELEGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-sky-400 sm:text-sm"
            >
              <span>Get Pro Code on Telegram (@yizaha09)</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>

            <div className="rounded-xl border border-white/[0.07] bg-surface/80 p-3">
              <p className="text-[11px] font-medium text-ink-muted">
                Ready-to-send message:
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                &ldquo;{COPY_TEMPLATE}&rdquo;
              </p>
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-3 text-xs font-medium text-ink transition-colors hover:border-white/25 hover:bg-white/[0.09]"
              >
                {copiedTemplate ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Message Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
