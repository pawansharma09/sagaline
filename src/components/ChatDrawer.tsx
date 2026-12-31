import {
  Crown,
  SendHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  clearProCode,
  FREE_DAILY_LIMIT,
  incrementDailyUsage,
  readDailyUsage,
  readSavedProCode,
} from '../lib/chatStorage';
import { hexToRgba } from '../lib/format';
import { ProAccessModal } from './ProAccessModal';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

interface ChatDrawerProps {
  open: boolean;
  onClose: () => void;
  activeUniverseName?: string;
  accentColor: string;
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyBase: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`list-${keyBase}`} className="my-1.5 list-disc space-y-1 pl-4">
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineBold(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }
    flushList(idx);
    blocks.push(
      <p key={`p-${idx}`} className={blocks.length > 0 ? 'mt-2' : undefined}>
        {renderInlineBold(line)}
      </p>
    );
  });
  flushList(lines.length);

  return <div className="leading-relaxed">{blocks}</div>;
}

export function ChatDrawer({
  open,
  onClose,
  activeUniverseName,
  accentColor,
}: ChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [usedToday, setUsedToday] = useState(() => readDailyUsage().count);
  const [proCode, setProCode] = useState<string | null>(() => readSavedProCode());
  const [proModalOpen, setProModalOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const proActive = Boolean(proCode);
  const remainingToday = Math.max(0, FREE_DAILY_LIMIT - usedToday);
  const limitReached = !proActive && remainingToday <= 0;

  // Refresh daily count (handles midnight rollover automatically) on open.
  useEffect(() => {
    if (!open) return;
    setUsedToday(readDailyUsage().count);
    setProCode(readSavedProCode());
    window.setTimeout(() => inputRef.current?.focus(), 180);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !proModalOpen) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, proModalOpen, onClose]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const starterPrompts = useMemo(() => {
    if (activeUniverseName) {
      return [
        'What should I watch next?',
        'Explain the timeline in 60 seconds',
        'Which titles can I skip?',
      ];
    }
    return [
      'Best universe to binge this weekend?',
      'Which Indian movie universes are connected?',
      'Suggest a spoiler-free thriller series',
    ];
  }, [activeUniverseName]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const latestUsage = readDailyUsage().count;
    setUsedToday(latestUsage);
    if (!proActive && latestUsage >= FREE_DAILY_LIMIT) {
      setProModalOpen(true);
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload = messages
      .filter((msg) => !msg.isError)
      .slice(-10)
      .map((msg) => ({ role: msg.role, text: msg.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          activeUniverse: activeUniverseName ?? '',
          proCode: proCode ?? '',
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        proActive?: boolean;
      };

      if (!response.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text:
              data.error ??
              'Could not reach the guide right now. Please try again in a moment.',
            isError: true,
          },
        ]);
        return;
      }

      // If a stored code is no longer valid server-side, clear it quietly.
      if (proCode && data.proActive === false) {
        clearProCode();
        setProCode(null);
      }

      if (!data.proActive) {
        const nextCount = incrementDailyUsage();
        setUsedToday(nextCount);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Could not reach the guide right now. Please check your connection and try again.',
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] sm:bg-black/45"
        aria-hidden="true"
        onClick={onClose}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Movie and Series Guide"
        className="fixed inset-0 z-[60] flex h-[100dvh] w-full flex-col overflow-hidden bg-surface shadow-cinematic sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(680px,calc(100dvh-2.5rem))] sm:w-[410px] sm:rounded-2xl sm:border sm:border-white/[0.12] animate-fade-up"
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] bg-obsidian/90 px-4 py-3 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: hexToRgba(accentColor, 0.16),
                color: accentColor,
              }}
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-sm font-bold text-ink sm:text-base">
                Movie &amp; Series Guide
              </h2>
              <p className="truncate text-[11px] text-ink-muted">
                {activeUniverseName
                  ? `Focused on ${activeUniverseName}`
                  : 'Spoiler-free watch orders & picks'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                aria-label="Clear conversation"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-white/[0.07] hover:text-ink"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-white/[0.07] hover:text-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Quota & Pro Access bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2">
          {proActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">
              <Crown className="h-3 w-3" />
              <span>Pro Active</span>
            </span>
          ) : (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium tabular-nums text-ink-secondary">
              {remainingToday}/{FREE_DAILY_LIMIT} left today
            </span>
          )}

          <button
            type="button"
            onClick={() => setProModalOpen(true)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 text-[11px] font-semibold text-amber-200 transition-colors hover:bg-amber-400/20"
          >
            <Crown className="h-3 w-3" />
            <span>{proActive ? 'Manage Pro' : 'Pro Access'}</span>
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <div className="space-y-4 py-2">
              <div className="rounded-2xl border border-white/[0.08] bg-obsidian/50 p-4">
                <p className="font-display text-base font-bold text-ink">
                  Ask anything before you hit play.
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  Get spoiler-free watch orders, skip guides, and recommendations
                  across Hollywood, Bollywood, South Indian universes, anime, and
                  standalones.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  Quick questions
                </p>
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-2.5 text-left text-xs font-medium text-ink transition-colors hover:border-white/25 hover:bg-white/[0.07]"
                  >
                    <span>{prompt}</span>
                    <SendHorizontal
                      className="h-3.5 w-3.5 shrink-0 opacity-70"
                      style={{ color: accentColor }}
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'rounded-br-md font-medium text-obsidian'
                      : msg.isError
                        ? 'rounded-bl-md border border-rose-400/25 bg-rose-400/10 text-rose-100'
                        : 'rounded-bl-md border border-white/[0.08] bg-obsidian/70 text-ink-secondary'
                  }`}
                  style={
                    msg.role === 'user' ? { backgroundColor: accentColor } : undefined
                  }
                >
                  {msg.role === 'assistant' ? (
                    <FormattedReply text={msg.text} />
                  ) : (
                    msg.text
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start" aria-label="Guide is replying">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-white/[0.08] bg-obsidian/70 px-4 py-3">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-secondary [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-secondary [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-secondary" />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Composer */}
        <div className="shrink-0 border-t border-white/[0.08] bg-obsidian/90 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {limitReached ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3 text-center">
              <p className="text-xs text-amber-100">
                You&apos;ve used all {FREE_DAILY_LIMIT} free messages for today.
                Come back after midnight or unlock unlimited chats.
              </p>
              <button
                type="button"
                onClick={() => setProModalOpen(true)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-amber-400 px-4 text-xs font-semibold text-obsidian hover:bg-amber-300"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>Unlock Pro Access</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={
                  activeUniverseName
                    ? `Ask about ${activeUniverseName}...`
                    : 'Ask what to watch next...'
                }
                maxLength={1200}
                className="min-h-[44px] min-w-0 flex-1 rounded-full border border-white/[0.12] bg-surface px-4 text-sm text-ink placeholder:text-ink-muted focus:border-white/30 focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-obsidian transition-opacity hover:opacity-90 disabled:opacity-40"
                style={{ backgroundColor: accentColor }}
              >
                <SendHorizontal className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </aside>

      <ProAccessModal
        open={proModalOpen}
        onClose={() => setProModalOpen(false)}
        proActive={proActive}
        accentColor={accentColor}
        onProActivated={(code) => setProCode(code)}
        onProRemoved={() => setProCode(null)}
      />
    </>
  );
}
