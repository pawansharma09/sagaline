import {
  Check,
  Copy,
  Download,
  Link2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  applyBackupPayload,
  createShareableBackupUrl,
  downloadBackupFile,
  summarizeBackup,
  validateBackupPayload,
} from '../lib/backup';
import { resetAllProgress, resetUniverseWatched } from '../lib/storage';
import type { ProgressBackupPayload, UniverseMeta } from '../types/universe';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  onProgressChanged: () => void;
  activeUniverse?: UniverseMeta;
  totalWatched: number;
}

export function BackupModal({
  open,
  onClose,
  onProgressChanged,
  activeUniverse,
  totalWatched,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [pendingImport, setPendingImport] =
    useState<ProgressBackupPayload | null>(null);
  const [confirmReset, setConfirmReset] = useState<'none' | 'universe' | 'all'>(
    'none'
  );

  useEffect(() => {
    if (!open) {
      setPendingImport(null);
      setStatusMessage(null);
      setConfirmReset('none');
      setCopiedLink(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownload = () => {
    const filename = downloadBackupFile();
    setStatusMessage({
      tone: 'ok',
      text: `Saved backup file (${filename}). Keep it somewhere safe to restore anytime.`,
    });
  };

  const handleCopyLink = async () => {
    try {
      const shareUrl = await createShareableBackupUrl();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('textarea');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      setStatusMessage({
        tone: 'ok',
        text: 'Shareable link copied. Open it on any device to bring your watch history over.',
      });
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Could not copy the link automatically. Try downloading a backup file instead.',
      });
    }
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const validated = validateBackupPayload(parsed);
      if (!validated) {
        setStatusMessage({
          tone: 'error',
          text: 'That file does not look like a SagaLine backup.',
        });
        return;
      }
      setPendingImport(validated);
      setStatusMessage(null);
    } catch {
      setStatusMessage({
        tone: 'error',
        text: 'Could not read that backup file. Please choose a valid SagaLine download.',
      });
    }
  };

  const commitImport = (mode: 'merge' | 'replace') => {
    if (!pendingImport) return;
    applyBackupPayload(pendingImport, mode);
    const { totalWatched: count, universeCount } = summarizeBackup(pendingImport);
    setPendingImport(null);
    onProgressChanged();
    setStatusMessage({
      tone: 'ok',
      text:
        mode === 'merge'
          ? `Merged ${count} watched ${count === 1 ? 'title' : 'titles'} across ${universeCount} ${universeCount === 1 ? 'universe' : 'universes'}.`
          : `Restored ${count} watched ${count === 1 ? 'title' : 'titles'} across ${universeCount} ${universeCount === 1 ? 'universe' : 'universes'}.`,
    });
  };

  const executeReset = () => {
    if (confirmReset === 'universe' && activeUniverse) {
      resetUniverseWatched(activeUniverse.slug);
      setStatusMessage({
        tone: 'ok',
        text: `Cleared watched history for ${activeUniverse.name}.`,
      });
    } else if (confirmReset === 'all') {
      resetAllProgress();
      setStatusMessage({
        tone: 'ok',
        text: 'Cleared watched history across all universes.',
      });
    }
    setConfirmReset('none');
    onProgressChanged();
  };

  const pendingSummary = pendingImport ? summarizeBackup(pendingImport) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/[0.12] bg-surface-raised shadow-cinematic animate-fade-up"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <h2
              id="backup-modal-title"
              className="font-display text-xl font-bold text-ink"
            >
              Save &amp; Restore Progress
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {totalWatched > 0
                ? `You have ${totalWatched} watched ${totalWatched === 1 ? 'title' : 'titles'} saved on this device.`
                : 'Your watch history saves automatically on this device.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-white/[0.07] hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* Primary backup actions */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex flex-col items-start rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left transition-all hover:border-white/25 hover:bg-white/[0.07]"
            >
              <div className="flex w-full items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
                  {copiedLink ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Link2 className="h-4 w-4" />
                  )}
                </span>
                <Copy className="h-3.5 w-3.5 text-ink-muted" />
              </div>
              <span className="mt-3 font-display text-sm font-semibold text-ink">
                {copiedLink ? 'Link Copied' : 'Copy Shareable Link'}
              </span>
              <span className="mt-1 text-xs leading-relaxed text-ink-muted">
                Open it on your phone or laptop to carry your watchlist across.
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="flex flex-col items-start rounded-xl border border-white/10 bg-white/[0.03] p-4 text-left transition-all hover:border-white/25 hover:bg-white/[0.07]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-400/15 text-sky-300">
                <Download className="h-4 w-4" />
              </span>
              <span className="mt-3 font-display text-sm font-semibold text-ink">
                Download Backup
              </span>
              <span className="mt-1 text-xs leading-relaxed text-ink-muted">
                Keep a personal snapshot of every watched title and preference.
              </span>
            </button>
          </div>

          {/* Restore from file */}
          <div className="rounded-xl border border-white/[0.08] bg-obsidian/45 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-ink">
                  Restore from a Backup File
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Choose a previously downloaded SagaLine file to merge or replace.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-white/30 hover:bg-white/[0.12] sm:w-auto"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Choose File</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="sr-only"
              />
            </div>

            {pendingImport && pendingSummary && (
              <div className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5">
                <p className="text-xs font-medium text-ink">
                  Ready to restore{' '}
                  <span className="tabular-nums font-semibold text-amber-200">
                    {pendingSummary.totalWatched}
                  </span>{' '}
                  watched{' '}
                  {pendingSummary.totalWatched === 1 ? 'title' : 'titles'} across{' '}
                  {pendingSummary.universeCount}{' '}
                  {pendingSummary.universeCount === 1 ? 'universe' : 'universes'}.
                </p>
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <button
                    type="button"
                    onClick={() => commitImport('merge')}
                    className="min-h-[44px] rounded-full bg-ink px-4 py-2 text-xs font-semibold text-obsidian transition-opacity hover:opacity-90"
                  >
                    Merge with Current
                  </button>
                  <button
                    type="button"
                    onClick={() => commitImport('replace')}
                    className="min-h-[44px] rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-white/[0.1]"
                  >
                    Replace Everything
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="min-h-[44px] rounded-full px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {statusMessage && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                statusMessage.tone === 'ok'
                  ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-200'
                  : 'border-rose-400/25 bg-rose-400/10 text-rose-200'
              }`}
              role="status"
            >
              {statusMessage.text}
            </div>
          )}

          {/* Reset controls with inline confirmation */}
          <div className="border-t border-white/[0.08] pt-4">
            {confirmReset === 'none' ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ink-muted">Start fresh</span>
                <div className="flex flex-wrap gap-2">
                  {activeUniverse && (
                    <button
                      type="button"
                      onClick={() => setConfirmReset('universe')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-rose-400/35 hover:bg-rose-400/10 hover:text-rose-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reset {activeUniverse.monogram}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirmReset('all')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/10 px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-rose-400/35 hover:bg-rose-400/10 hover:text-rose-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset All Universes</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/25 bg-rose-400/[0.08] px-3.5 py-2.5">
                <span className="text-xs text-rose-100">
                  {confirmReset === 'universe' && activeUniverse
                    ? `Clear all watched marks for ${activeUniverse.name}?`
                    : 'Clear all watched marks across every universe?'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={executeReset}
                    className="min-h-[44px] rounded-full bg-rose-500 px-4 text-xs font-semibold text-white hover:bg-rose-400"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset('none')}
                    className="min-h-[44px] rounded-full px-3.5 text-xs font-medium text-rose-100/80 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
