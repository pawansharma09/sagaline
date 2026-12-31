import { ArrowRight, CalendarClock, Clock } from 'lucide-react';
import { memo } from 'react';
import { Link } from 'react-router-dom';
import {
  computeCompletionPercent,
  formatRuntime,
  formatUpcomingDate,
  hexToRgba,
} from '../lib/format';
import type { UniverseMeta } from '../types/universe';
import { UniverseBannerArt } from './UniverseArtwork';
import { UniverseBadge } from './UniverseBadge';

interface UniverseCardProps {
  universe: UniverseMeta;
  watchedCount: number;
  index: number;
}

function UniverseCardComponent({
  universe,
  watchedCount,
  index,
}: UniverseCardProps) {
  const percent = computeCompletionPercent(watchedCount, universe.totalTitles);
  const isComplete = watchedCount >= universe.totalTitles && universe.totalTitles > 0;
  const hasStarted = watchedCount > 0;

  return (
    <Link
      to={`/universe/${universe.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-surface/95 transition-transform duration-300 will-change-transform hover:-translate-y-1 hover:border-white/[0.18] hover:bg-surface-raised hover:shadow-cinematic focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 animate-fade-up"
      style={{
        animationDelay: `${Math.min(index * 45, 360)}ms`,
      }}
    >
      {/* Inline SVG gradient banner artwork — zero external images */}
      <div className="relative h-24 w-full shrink-0 overflow-hidden">
        <UniverseBannerArt
          accentColor={universe.accentColor}
          motif={universe.artworkMotif}
          seedKey={universe.slug}
          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `linear-gradient(90deg, transparent, ${hexToRgba(universe.accentColor, 0.9)}, transparent)`,
          }}
          aria-hidden="true"
        />
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full border border-white/15 bg-black/45 px-2.5 py-0.5 text-[11px] font-medium text-ink backdrop-blur-md">
            {universe.category}
          </span>
        </div>
        <div className="absolute bottom-2 left-5 sm:left-6">
          <UniverseBadge universe={universe} />
        </div>
      </div>

      <div className="relative flex flex-1 flex-col px-5 pb-5 pt-2 sm:px-6 sm:pb-6">
        <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums text-ink-muted">
          <span>{universe.yearSpan}</span>
          <span className="font-medium text-ink-secondary">
            {universe.totalTitles} {universe.totalTitles === 1 ? 'title' : 'titles'}
          </span>
        </div>

        <div className="mt-2">
          <h2 className="font-display text-xl font-bold leading-tight text-ink transition-colors group-hover:text-white">
            {universe.name}
          </h2>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-secondary">
            {universe.tagline}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-xs text-ink-muted">
          <Clock className="h-3.5 w-3.5" />
          <span className="tabular-nums">{formatRuntime(universe.totalMinutes)} total</span>
        </div>

        {universe.nextReleaseTitle && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2 text-xs">
            <CalendarClock
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
              style={{ color: universe.accentColor }}
            />
            <div className="min-w-0">
              <span className="text-ink-muted">Next up: </span>
              <span className="font-medium text-ink">{universe.nextReleaseTitle}</span>
              <span className="block text-[11px] tabular-nums text-ink-muted">
                {formatUpcomingDate(universe.nextReleaseDate)}
              </span>
            </div>
          </div>
        )}

        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between text-xs">
            <span className="tabular-nums font-medium text-ink">
              {isComplete
                ? 'Complete'
                : hasStarted
                  ? `Watched ${watchedCount} of ${universe.totalTitles}`
                  : 'Ready to start'}
            </span>
            <span
              className="tabular-nums font-semibold"
              style={{ color: hasStarted ? universe.accentColor : '#747D94' }}
            >
              {percent}%
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${percent}%`,
                backgroundColor: universe.accentColor,
                boxShadow:
                  percent > 0
                    ? `0 0 12px ${hexToRgba(universe.accentColor, 0.65)}`
                    : 'none',
              }}
            />
          </div>

          <div className="mt-4 flex items-center justify-between text-xs font-medium text-ink-secondary transition-colors group-hover:text-ink">
            <span>{hasStarted && !isComplete ? 'Continue watching' : 'Explore timeline'}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </div>
        </div>
      </div>
    </Link>
  );
}

export const UniverseCard = memo(UniverseCardComponent);
