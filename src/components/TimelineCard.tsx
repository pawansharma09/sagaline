import {
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  ExternalLink,
  Film,
  Sparkles,
  Star,
  Tv,
} from 'lucide-react';
import { memo } from 'react';
import {
  formatOrderIndex,
  formatRuntime,
  hexToRgba,
} from '../lib/format';
import type {
  CharacterRole,
  EntryType,
  EssentialTag,
  SortMode,
  TimelineEntry,
  UniverseMotif,
} from '../types/universe';
import { TimelinePosterArt } from './UniverseArtwork';

interface TimelineCardProps {
  entry: TimelineEntry;
  displayOrder: number;
  sortMode: SortMode;
  accentColor: string;
  motif: UniverseMotif;
  monogram: string;
  watched: boolean;
  expanded: boolean;
  isNextUp: boolean;
  isHighlighted: boolean;
  isFirstInList: boolean;
  isLastInList: boolean;
  onToggleWatched: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onMarkThrough: (id: string) => void;
}

const TYPE_META: Record<EntryType, { label: string; Icon: typeof Film }> = {
  film: { label: 'Film', Icon: Film },
  series: { label: 'Series', Icon: Tv },
  special: { label: 'Special', Icon: Sparkles },
};

const TAG_STYLE: Record<
  EssentialTag,
  { label: string; className: string }
> = {
  essential: {
    label: 'Essential',
    className:
      'border-amber-400/30 bg-amber-400/10 text-amber-200',
  },
  recommended: {
    label: 'Recommended',
    className:
      'border-sky-400/25 bg-sky-400/10 text-sky-200',
  },
  optional: {
    label: 'Optional',
    className:
      'border-white/10 bg-white/[0.04] text-ink-muted',
  },
};

const ROLE_CHIP_STYLE: Record<
  CharacterRole,
  { label: string; chipClass: string; dotClass: string }
> = {
  hero: {
    label: 'Hero',
    chipClass: 'border-sky-400/25 bg-sky-400/[0.09] text-sky-200',
    dotClass: 'bg-sky-400',
  },
  villain: {
    label: 'Villain',
    chipClass: 'border-rose-400/25 bg-rose-400/[0.09] text-rose-200',
    dotClass: 'bg-rose-400',
  },
  ally: {
    label: 'Ally',
    chipClass: 'border-emerald-400/25 bg-emerald-400/[0.09] text-emerald-200',
    dotClass: 'bg-emerald-400',
  },
  antihero: {
    label: 'Antihero',
    chipClass: 'border-amber-400/25 bg-amber-400/[0.09] text-amber-200',
    dotClass: 'bg-amber-400',
  },
};

function TimelineCardComponent({
  entry,
  displayOrder,
  sortMode,
  accentColor,
  motif,
  monogram,
  watched,
  expanded,
  isNextUp,
  isHighlighted,
  isFirstInList,
  isLastInList,
  onToggleWatched,
  onToggleExpand,
  onMarkThrough,
}: TimelineCardProps) {
  const { label: typeLabel, Icon: TypeIcon } = TYPE_META[entry.type];
  const tagStyle = TAG_STYLE[entry.essentialTag];

  return (
    <div
      id={`entry-${entry.id}`}
      className="timeline-row-perf relative flex scroll-mt-24 gap-3 sm:gap-5"
      style={
        isHighlighted
          ? ({ '--flash-color': hexToRgba(accentColor, 0.55) } as React.CSSProperties)
          : undefined
      }
    >
      {/* Left cinematic timeline rail */}
      <div className="relative hidden w-8 shrink-0 flex-col items-center sm:flex" aria-hidden="true">
        <div
          className="w-px flex-1"
          style={{
            backgroundColor: isFirstInList
              ? 'transparent'
              : watched
                ? hexToRgba(accentColor, 0.65)
                : 'rgba(255,255,255,0.1)',
          }}
        />
        <div
          className="relative z-10 h-3 w-3 shrink-0 rounded-full transition-all duration-300"
          style={{
            backgroundColor: watched ? accentColor : isNextUp ? '#08090C' : '#1A1E29',
            border: watched
              ? `2px solid ${accentColor}`
              : isNextUp
                ? `2px solid ${accentColor}`
                : '2px solid rgba(255,255,255,0.22)',
            boxShadow: watched
              ? `0 0 12px ${hexToRgba(accentColor, 0.7)}`
              : isNextUp
                ? `0 0 10px ${hexToRgba(accentColor, 0.55)}`
                : 'none',
          }}
        />
        <div
          className="w-px flex-1"
          style={{
            backgroundColor: isLastInList
              ? 'transparent'
              : watched
                ? hexToRgba(accentColor, 0.45)
                : 'rgba(255,255,255,0.1)',
          }}
        />
      </div>

      {/* Expandable Card */}
      <article
        className={`group relative mb-3 flex-1 overflow-hidden rounded-2xl border transition-all duration-200 ${
          isHighlighted ? 'jump-highlight' : ''
        } ${
          expanded
            ? 'border-white/20 bg-surface-raised shadow-cinematic'
            : watched
              ? 'border-white/[0.06] bg-surface/60 hover:border-white/[0.14] hover:bg-surface/90'
              : isNextUp
                ? 'border-white/[0.16] bg-surface hover:border-white/25 hover:bg-surface-raised'
                : 'border-white/[0.08] bg-surface/90 hover:border-white/[0.16] hover:bg-surface-raised'
        }`}
      >
        {/* Subtle left accent strip on the active Next Up card */}
        {isNextUp && !watched && (
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-[3px]"
            style={{ backgroundColor: accentColor }}
            aria-hidden="true"
          />
        )}

        <div className="flex items-start gap-1.5 p-2.5 sm:items-center sm:gap-3 sm:p-4">
          {/* One-click Watched toggle (full 44x44px touch target wrapping crisp 32px circle) */}
          <button
            type="button"
            onClick={() => onToggleWatched(entry.id)}
            aria-pressed={watched}
            aria-label={
              watched
                ? `Mark ${entry.title} as unwatched`
                : `Mark ${entry.title} as watched`
            }
            className="group/check flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full border transition-transform duration-200 ${
                watched
                  ? 'animate-check-pop border-transparent text-obsidian'
                  : 'border-white/20 bg-white/[0.03] text-transparent group-hover/check:border-white/45 group-hover/check:bg-white/[0.08] group-hover/check:text-white/40'
              }`}
              style={
                watched
                  ? {
                      backgroundColor: accentColor,
                      boxShadow: `0 0 16px ${hexToRgba(accentColor, 0.45)}`,
                    }
                  : undefined
              }
            >
              <Check className="h-4 w-4 stroke-[2.75]" />
            </span>
          </button>

          {/* Expandable header trigger with compact lazy poster thumbnail (CLS = 0) */}
          <button
            type="button"
            onClick={() => onToggleExpand(entry.id)}
            aria-expanded={expanded}
            className="flex min-h-[44px] min-w-0 flex-1 items-start justify-between gap-2.5 py-0.5 pr-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:items-center sm:gap-3 sm:py-0 sm:pr-0"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
              <div className={expanded ? 'hidden sm:block' : 'block'}>
                <TimelinePosterArt
                  title={entry.title}
                  entryId={entry.id}
                  type={entry.type}
                  displayOrder={displayOrder}
                  releaseYear={entry.releaseYear}
                  accentColor={accentColor}
                  motif={motif}
                  monogram={monogram}
                  upcoming={entry.status === 'upcoming'}
                  posterUrl={entry.posterUrl}
                  compact
                />
              </div>
              <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className="font-display text-xs font-semibold tabular-nums text-ink-muted">
                  {formatOrderIndex(displayOrder)}
                </span>

                <h3
                  className={`font-display text-base font-semibold leading-snug transition-colors sm:text-[17px] ${
                    watched
                      ? 'text-ink-secondary line-through decoration-white/25'
                      : 'text-ink group-hover:text-white'
                  }`}
                >
                  {entry.title}
                </h3>

                {entry.status === 'upcoming' && (
                  <span className="rounded-full border border-sky-400/[0.35] bg-sky-400/[0.12] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-200">
                    Upcoming
                  </span>
                )}

                {isNextUp && !watched && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                    style={{
                      color: accentColor,
                      backgroundColor: hexToRgba(accentColor, 0.14),
                    }}
                  >
                    Next Up
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1 text-ink-secondary">
                  <TypeIcon className="h-3.5 w-3.5 text-ink-muted" />
                  {typeLabel}
                </span>

                <span className="tabular-nums">
                  {sortMode === 'chronological'
                    ? entry.inUniverseDate
                    : entry.releaseYear}
                </span>

                {String(entry.releaseYear) !== entry.inUniverseDate.trim() && (
                  <span className="hidden tabular-nums sm:inline">
                    {sortMode === 'chronological'
                      ? `(${entry.releaseYear})`
                      : entry.inUniverseDate}
                  </span>
                )}

                {entry.runtimeMinutes > 0 && (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3 w-3" />
                    {formatRuntime(entry.runtimeMinutes)}
                  </span>
                )}

                {entry.rating > 0 && (
                  <span className="inline-flex items-center gap-1 tabular-nums text-ink-secondary">
                    <Star className="h-3 w-3 fill-amber-400/90 text-amber-400" />
                    {entry.rating.toFixed(1)}
                  </span>
                )}

                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide ${tagStyle.className}`}
                >
                  {tagStyle.label}
                </span>
              </div>

              {entry.keyCharacters && entry.keyCharacters.length > 0 && (
                <div
                  className="mt-2 flex flex-wrap items-center gap-1.5"
                  aria-label="Key characters"
                >
                  {entry.keyCharacters.map((character) => {
                    const roleStyle = ROLE_CHIP_STYLE[character.role];
                    return (
                      <span
                        key={`${character.name}-${character.role}`}
                        title={roleStyle.label}
                        className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none ${roleStyle.chipClass}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${roleStyle.dotClass}`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{character.name}</span>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
            </div>

            <ChevronDown
              className={`mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform duration-300 sm:mt-0 ${
                expanded ? 'rotate-180 text-ink' : 'group-hover:text-ink-secondary'
              }`}
            />
          </button>
        </div>

        {/* Smooth expandable body */}
        <div className="accordion-panel" data-open={expanded}>
          <div className="accordion-inner">
            <div className="border-t border-white/[0.07] px-4 pb-4 pt-4 sm:pl-16 sm:pr-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <TimelinePosterArt
                  title={entry.title}
                  entryId={entry.id}
                  type={entry.type}
                  displayOrder={displayOrder}
                  releaseYear={entry.releaseYear}
                  accentColor={accentColor}
                  motif={motif}
                  monogram={monogram}
                  upcoming={entry.status === 'upcoming'}
                  posterUrl={entry.posterUrl}
                />

                <div className="min-w-0 flex-1">
                  <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
                    {entry.synopsis}
                  </p>

                  {entry.keyCharacters && entry.keyCharacters.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {entry.keyCharacters.map((character) => {
                        const roleStyle = ROLE_CHIP_STYLE[character.role];
                        return (
                          <span
                            key={`detail-${character.name}-${character.role}`}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${roleStyle.chipClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${roleStyle.dotClass}`}
                              aria-hidden="true"
                            />
                            <span>{character.name}</span>
                            <span className="opacity-65">· {roleStyle.label}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <dl className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-white/[0.06] bg-obsidian/45 p-3 text-xs min-[420px]:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="text-ink-muted">Era</dt>
                      <dd className="mt-0.5 font-medium text-ink">{entry.era}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Saga</dt>
                      <dd className="mt-0.5 font-medium text-ink">{entry.saga}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">In-Story Time</dt>
                      <dd className="mt-0.5 font-medium tabular-nums text-ink">
                        {entry.inUniverseDate}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">Order Guide</dt>
                      <dd className="mt-0.5 font-medium tabular-nums text-ink">
                        Story #{entry.chronologicalOrder} · Released #{entry.releaseOrder}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                    <a
                      href={entry.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-semibold text-obsidian transition-transform duration-150 hover:scale-[1.02] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:w-auto"
                      style={{
                        backgroundColor: accentColor,
                      }}
                    >
                      <span>
                        {entry.status === 'upcoming'
                          ? 'Track Release'
                          : 'Where to Watch'}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onToggleWatched(entry.id)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-white/25 hover:bg-white/[0.09] sm:w-auto"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{watched ? 'Mark Unwatched' : 'Mark Watched'}</span>
                    </button>

                    {!watched && displayOrder > 1 && (
                      <button
                        type="button"
                        onClick={() => onMarkThrough(entry.id)}
                        className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-white/10 bg-transparent px-4 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-white/20 hover:bg-white/[0.05] hover:text-ink sm:w-auto"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span>Mark all through #{displayOrder}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

export const TimelineCard = memo(TimelineCardComponent);
