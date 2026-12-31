import { Sparkles, X } from 'lucide-react';
import { summarizeBackup } from '../lib/backup';
import type { ProgressBackupPayload } from '../types/universe';

interface HashRestoreBannerProps {
  payload: ProgressBackupPayload;
  onApply: (mode: 'merge' | 'replace') => void;
  onDismiss: () => void;
}

export function HashRestoreBanner({
  payload,
  onApply,
  onDismiss,
}: HashRestoreBannerProps) {
  const { totalWatched, universeCount } = summarizeBackup(payload);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restore-link-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-surface-raised p-6 shadow-cinematic animate-fade-up">
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
            <Sparkles className="h-5 w-5" />
          </span>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            className="rounded-lg p-1 text-ink-muted hover:bg-white/[0.06] hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="restore-link-title"
          className="mt-4 font-display text-xl font-bold text-ink"
        >
          Restore Saved Progress?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          This link includes{' '}
          <span className="tabular-nums font-semibold text-ink">
            {totalWatched}
          </span>{' '}
          watched {totalWatched === 1 ? 'title' : 'titles'} across{' '}
          <span className="tabular-nums font-semibold text-ink">
            {universeCount}
          </span>{' '}
          {universeCount === 1 ? 'universe' : 'universes'}. Choose how you would
          like to apply it.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => onApply('merge')}
            className="flex-1 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-obsidian transition-opacity hover:opacity-90"
          >
            Merge Progress
          </button>
          <button
            type="button"
            onClick={() => onApply('replace')}
            className="flex-1 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white/[0.1]"
          >
            Replace Mine
          </button>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="mt-3 w-full rounded-full py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
