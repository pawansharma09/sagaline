import {
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Film,
  Sparkles,
  Tv,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildBingePlan } from '../lib/bingePlanner';
import { formatRuntime, hexToRgba } from '../lib/format';
import type { SortMode, TimelineEntry, UniverseMeta } from '../types/universe';

interface BingePlannerProps {
  universe: UniverseMeta;
  entries: TimelineEntry[];
  watchedIds: Set<string>;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
  onToggleWatched: (id: string) => void;
}

const DAY_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});

const FINISH_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

export function BingePlanner({
  universe,
  entries,
  watchedIds,
  sortMode,
  onSortModeChange,
  onToggleWatched,
}: BingePlannerProps) {
  const [dailyHours, setDailyHours] = useState(2.5);
  const [essentialOnly, setEssentialOnly] = useState(false);
  const [visibleDaysLimit, setVisibleDaysLimit] = useState(14);

  const plan = useMemo(
    () =>
      buildBingePlan({
        entries,
        watchedIds,
        sortMode,
        dailyHours,
        essentialOnly,
      }),
    [entries, watchedIds, sortMode, dailyHours, essentialOnly]
  );

  const visibleDays = plan.days.slice(0, visibleDaysLimit);
  const hasMoreDays = plan.days.length > visibleDaysLimit;

  return (
    <section className="space-y-6 animate-fade-up" aria-label="Binge planner">
      {/* Control card */}
      <div className="rounded-2xl border border-white/[0.08] bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Binge Planner
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Pick how much time you have each day and get a realistic day-by-day
              watch schedule for your unwatched titles.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Schedule order"
              className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-full border border-white/10 bg-obsidian/70 p-1"
            >
              {(['chronological', 'release'] as const).map((mode) => {
                const active = sortMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onSortModeChange(mode)}
                    aria-pressed={active}
                    className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#F4F6FA] text-[#08090C] shadow-sm'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {mode === 'chronological' ? 'Story Order' : 'Release Order'}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setEssentialOnly((prev) => !prev)}
              aria-pressed={essentialOnly}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition-colors ${
                essentialOnly
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-obsidian/60 text-ink-secondary hover:border-white/20 hover:text-ink'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Essential Only</span>
            </button>
          </div>
        </div>

        {/* Daily Watch Time Slider */}
        <div className="mt-6 rounded-xl border border-white/[0.07] bg-obsidian/50 p-4">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="daily-hours-slider"
              className="text-sm font-medium text-ink"
            >
              Daily watch pace
            </label>
            <span
              className="rounded-full px-3 py-1 font-display text-sm font-bold tabular-nums"
              style={{
                color: universe.accentColor,
                backgroundColor: hexToRgba(universe.accentColor, 0.14),
              }}
            >
              {dailyHours % 1 === 0 ? dailyHours : dailyHours.toFixed(1)}{' '}
              {dailyHours === 1 ? 'hour' : 'hours'} / day
            </span>
          </div>

          <input
            id="daily-hours-slider"
            type="range"
            min={1}
            max={6}
            step={0.5}
            value={dailyHours}
            onChange={(event) => {
              setDailyHours(Number(event.target.value));
              setVisibleDaysLimit(14);
            }}
            className="mt-3 h-3 w-full cursor-pointer appearance-none rounded-full bg-white/10"
            style={{ accentColor: universe.accentColor }}
          />
          <div className="mt-2 flex justify-between text-[11px] tabular-nums text-ink-muted">
            <span>1h (relaxed)</span>
            <span>3h (evening marathon)</span>
            <span>6h (full binge)</span>
          </div>
        </div>

        {/* KPI Summary Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Remaining Time
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-ink">
              {plan.totalRemainingMinutes > 0
                ? formatRuntime(plan.totalRemainingMinutes)
                : '0m'}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Days Needed
            </p>
            <p
              className="mt-1 font-display text-2xl font-bold tabular-nums"
              style={{ color: universe.accentColor }}
            >
              {plan.totalDays} {plan.totalDays === 1 ? 'day' : 'days'}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Titles Left
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-ink">
              {plan.unwatchedCount}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Target Finish
            </p>
            <p className="mt-1 font-display text-lg font-bold tabular-nums text-ink sm:text-xl">
              {plan.estimatedFinishDate
                ? FINISH_DATE_FORMAT.format(plan.estimatedFinishDate)
                : 'Done!'}
            </p>
          </div>
        </div>
      </div>

      {/* Day-by-Day Schedule */}
      {plan.days.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-surface/70 px-6 py-12 text-center">
          <p className="font-display text-xl font-bold text-ink">
            {essentialOnly
              ? 'Every essential title is already watched!'
              : 'You are completely caught up!'}
          </p>
          <p className="mt-2 text-sm text-ink-secondary">
            {essentialOnly
              ? 'Turn off Essential Only to plan the remaining recommended and optional stories.'
              : 'Check the next release countdown above to see what is arriving next.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-col gap-1 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Suggested day-by-day schedule (multi-episode series are split into daily sessions)
            </span>
            <span className="tabular-nums">
              Showing {visibleDays.length} of {plan.days.length} days
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {visibleDays.map((day) => (
              <article
                key={day.dayNumber}
                className="flex flex-col rounded-2xl border border-white/[0.08] bg-surface/90 p-4 transition-colors hover:border-white/[0.14]"
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="rounded-lg px-2 py-0.5 font-display text-xs font-bold tabular-nums"
                      style={{
                        color: universe.accentColor,
                        backgroundColor: hexToRgba(universe.accentColor, 0.14),
                      }}
                    >
                      Day {day.dayNumber}
                    </span>
                    <span className="text-xs text-ink-secondary">
                      {DAY_DATE_FORMAT.format(day.date)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs tabular-nums text-ink-muted">
                    <Clock className="h-3 w-3" />
                    {formatRuntime(day.totalMinutes)}
                  </span>
                </div>

                <ul className="mt-3 space-y-2">
                  {day.items.map((item) => (
                    <li
                      key={item.key}
                      className="flex items-start justify-between gap-2.5 text-sm"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        {item.isFinalPartOfEntry && !item.partLabel ? (
                          <button
                            type="button"
                            onClick={() => onToggleWatched(item.entryId)}
                            aria-label={`Mark ${item.title} watched`}
                            className="-my-2 -ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                          >
                            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 text-transparent transition-colors hover:border-white/50 hover:text-white/50">
                              <Check className="h-3 w-3" />
                            </span>
                          </button>
                        ) : (
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-ink-muted">
                            {item.type === 'series' ? (
                              <Tv className="h-3.5 w-3.5" />
                            ) : (
                              <Film className="h-3.5 w-3.5" />
                            )}
                          </span>
                        )}

                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">
                            {item.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                            {item.partLabel && (
                              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-ink-secondary">
                                {item.partLabel}
                              </span>
                            )}
                            {item.isExtendedFeature && (
                              <span className="rounded bg-amber-400/10 px-1.5 py-0.5 text-amber-200">
                                Extended feature
                              </span>
                            )}
                            {item.essentialTag === 'essential' && (
                              <span className="text-amber-300/80">Essential</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 text-xs tabular-nums text-ink-secondary">
                        {formatRuntime(item.minutes)}
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {hasMoreDays && (
            <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => setVisibleDaysLimit((prev) => prev + 14)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-white/15 bg-surface px-5 text-xs font-semibold text-ink transition-colors hover:border-white/30 hover:bg-surface-raised sm:w-auto"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Show next 14 days</span>
              </button>
              <button
                type="button"
                onClick={() => setVisibleDaysLimit(plan.days.length)}
                className="min-h-[44px] w-full rounded-full border border-white/10 px-5 text-xs font-medium text-ink-secondary transition-colors hover:border-white/25 hover:text-ink sm:w-auto"
              >
                Show all {plan.days.length} days
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
