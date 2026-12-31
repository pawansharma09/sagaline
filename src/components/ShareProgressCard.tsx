import {
  Check,
  Copy,
  Download,
  Monitor,
  Share2,
  Smartphone,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeCompletionPercent,
  formatRuntime,
  hexToRgba,
} from '../lib/format';
import {
  computeFavoriteEra,
  renderProgressCardToCanvas,
  type ShareCardFormat,
} from '../lib/renderProgressCard';
import type { TimelineEntry, UniverseMeta } from '../types/universe';

interface ShareProgressCardProps {
  universe: UniverseMeta;
  entries: TimelineEntry[];
  watchedIds: Set<string>;
}

export function ShareProgressCard({
  universe,
  entries,
  watchedIds,
}: ShareProgressCardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [format, setFormat] = useState<ShareCardFormat>('story');
  const [viewerName, setViewerName] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const cardStats = useMemo(() => {
    const released = entries.filter((e) => e.status !== 'upcoming');
    let watchedCount = 0;
    let watchedMinutes = 0;
    let remainingMinutes = 0;

    for (const entry of released) {
      if (watchedIds.has(entry.id)) {
        watchedCount += 1;
        watchedMinutes += entry.runtimeMinutes;
      } else {
        remainingMinutes += entry.runtimeMinutes;
      }
    }

    const totalCount = released.length || entries.length;
    return {
      watchedCount,
      totalCount,
      percent: computeCompletionPercent(watchedCount, totalCount),
      watchedMinutes,
      remainingMinutes,
      favoriteEra: computeFavoriteEra(watchedIds, entries),
    };
  }, [entries, watchedIds]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    void renderProgressCardToCanvas(
      canvas,
      {
        universe,
        ...cardStats,
        viewerName,
      },
      format
    );
  }, [universe, cardStats, viewerName, format]);

  const getPngBlob = (): Promise<Blob | null> =>
    new Promise((resolve) => {
      canvasRef.current?.toBlob((blob) => resolve(blob), 'image/png', 1);
    });

  const handleDownload = async () => {
    const blob = await getPngBlob();
    if (!blob) return;
    const filename = `sagaline-${universe.slug}-${format}.png`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus(`Saved ${filename} — ready for Stories, WhatsApp, or X.`);
  };

  const handleCopyImage = async () => {
    try {
      if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
        setStatus('Your browser cannot copy images directly — use Download PNG.');
        return;
      }
      const blob = await getPngBlob();
      if (!blob) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setStatus('Card copied! Paste it directly into WhatsApp, X, or Discord.');
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setStatus('Could not copy image automatically — use Download PNG instead.');
    }
  };

  const handleNativeShare = async () => {
    try {
      const blob = await getPngBlob();
      if (!blob) return;
      const file = new File(
        [blob],
        `sagaline-${universe.slug}-${format}.png`,
        { type: 'image/png' }
      );
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${universe.name} Watch Progress`,
          text: `I've watched ${cardStats.percent}% of ${universe.name} (${formatRuntime(cardStats.watchedMinutes)})!`,
          files: [file],
        });
      } else {
        await handleDownload();
      }
    } catch {
      // User dismissed share sheet — no error needed.
    }
  };

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <section
      className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-[minmax(0,360px)_1fr] animate-fade-up"
      aria-label="Shareable progress card"
    >
      {/* Controls Column */}
      <div className="space-y-5 rounded-2xl border border-white/[0.08] bg-surface p-5 sm:p-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink">
            Shareable Progress Card
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Download a crisp summary image sized for Instagram Stories, WhatsApp
            Status, or desktop sharing on X.
          </p>
        </div>

        {/* Format Switch */}
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Layout Format
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setFormat('story')}
              aria-pressed={format === 'story'}
              className={`flex min-h-[68px] flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                format === 'story'
                  ? 'border-white/30 bg-white/[0.1] text-ink'
                  : 'border-white/[0.08] bg-obsidian/45 text-ink-secondary hover:border-white/20'
              }`}
            >
              <Smartphone className="h-4 w-4" />
              <span className="font-display text-sm font-bold">9:16 Story</span>
              <span className="text-[11px] text-ink-muted">1080 × 1920</span>
            </button>
            <button
              type="button"
              onClick={() => setFormat('wide')}
              aria-pressed={format === 'wide'}
              className={`flex min-h-[68px] flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                format === 'wide'
                  ? 'border-white/30 bg-white/[0.1] text-ink'
                  : 'border-white/[0.08] bg-obsidian/45 text-ink-secondary hover:border-white/20'
              }`}
            >
              <Monitor className="h-4 w-4" />
              <span className="font-display text-sm font-bold">16:9 Wide</span>
              <span className="text-[11px] text-ink-muted">1920 × 1080</span>
            </button>
          </div>
        </div>

        {/* Optional Personalization */}
        <div>
          <label
            htmlFor="share-viewer-name"
            className="text-xs font-semibold uppercase tracking-wider text-ink-muted"
          >
            Display Name (Optional)
          </label>
          <input
            id="share-viewer-name"
            type="text"
            maxLength={32}
            value={viewerName}
            onChange={(event) => setViewerName(event.target.value)}
            placeholder="e.g. Pawan or @handle"
            className="mt-2 min-h-[44px] w-full rounded-xl border border-white/10 bg-obsidian/[0.55] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-white/30 focus:outline-none"
          />
        </div>

        {/* Live Stats Snapshot */}
        <dl className="grid grid-cols-2 gap-2.5 rounded-xl border border-white/[0.07] bg-obsidian/45 p-3.5 text-xs">
          <div>
            <dt className="text-ink-muted">Watched</dt>
            <dd className="mt-0.5 font-display text-base font-bold tabular-nums text-ink">
              {cardStats.percent}%
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Hours Logged</dt>
            <dd
              className="mt-0.5 font-display text-base font-bold tabular-nums"
              style={{ color: universe.accentColor }}
            >
              {cardStats.watchedMinutes > 0 ? formatRuntime(cardStats.watchedMinutes) : '0h'}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-ink-muted">Favorite Era</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {cardStats.favoriteEra}
            </dd>
          </div>
          <div className="col-span-2 flex items-center justify-between border-t border-white/[0.06] pt-2 text-[11px]">
            <dt className="text-ink-muted">Released titles tracked</dt>
            <dd className="tabular-nums text-ink-secondary">
              {cardStats.watchedCount} / {cardStats.totalCount}
            </dd>
          </div>
        </dl>

        {/* Actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-obsidian transition-transform hover:scale-[1.01]"
            style={{ backgroundColor: universe.accentColor }}
          >
            <Download className="h-4 w-4" />
            <span>Download PNG</span>
          </button>

          <div className="grid grid-cols-1 gap-2.5 min-[380px]:grid-cols-2">
            <button
              type="button"
              onClick={handleCopyImage}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-white/25 hover:bg-white/[0.09]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? 'Copied' : 'Copy Image'}</span>
            </button>

            {canShareFiles && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-ink transition-colors hover:border-white/25 hover:bg-white/[0.09]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </button>
            )}
          </div>
        </div>

        {status && (
          <p
            className="rounded-xl border px-3 py-2 text-xs text-ink-secondary"
            style={{
              borderColor: hexToRgba(universe.accentColor, 0.3),
              backgroundColor: hexToRgba(universe.accentColor, 0.08),
            }}
            role="status"
          >
            {status}
          </p>
        )}
      </div>

      {/* Live Canvas Preview */}
      <div className="flex items-center justify-center rounded-2xl border border-white/[0.08] bg-obsidian/70 p-4 sm:p-6">
        <canvas
          ref={canvasRef}
          className={`rounded-2xl border border-white/10 shadow-cinematic ${
            format === 'story'
              ? 'max-h-[600px] w-auto max-w-full'
              : 'w-full max-w-[780px] h-auto'
          }`}
          aria-label={`Preview of ${universe.name} ${format} progress card`}
        />
      </div>
    </section>
  );
}
