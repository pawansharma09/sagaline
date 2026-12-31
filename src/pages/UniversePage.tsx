import {
  CalendarClock,
  Clock,
  Image as ImageIcon,
  ListOrdered,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useParams } from 'react-router-dom';
import { CountdownBanner } from '../components/CountdownBanner';
import { ProgressHud } from '../components/ProgressHud';
import { TimelineCard } from '../components/TimelineCard';
import { UniverseBannerArt } from '../components/UniverseArtwork';
import { UniverseBadge } from '../components/UniverseBadge';
import { getUniverseBySlug } from '../data/registry';
import { formatRuntime, hexToRgba } from '../lib/format';
import { hasUniverseQuiz } from '../lib/loadQuiz';
import { loadUniverseTimeline } from '../lib/loadUniverse';
import { updateRouteSeo } from '../lib/seo';
import { readUniverseState, writeUniverseState } from '../lib/storage';
import type {
  SortMode,
  TimelineEntry,
  UniverseProgressState,
} from '../types/universe';
import { NotFoundPage } from './NotFoundPage';

const BingePlanner = lazy(() =>
  import('../components/BingePlanner').then((mod) => ({
    default: mod.BingePlanner,
  }))
);
const UniverseQuiz = lazy(() =>
  import('../components/UniverseQuiz').then((mod) => ({
    default: mod.UniverseQuiz,
  }))
);
const ShareProgressCard = lazy(() =>
  import('../components/ShareProgressCard').then((mod) => ({
    default: mod.ShareProgressCard,
  }))
);

interface UniversePageProps {
  externalRevision: number;
  onProgressMutated: () => void;
}

interface TimelineSection {
  key: string;
  label: string;
  items: { entry: TimelineEntry; displayOrder: number }[];
  watchedInSection: number;
}

type UniverseTab = 'timeline' | 'planner' | 'quiz' | 'share';

function TimelineSkeleton() {
  return (
    <div className="space-y-3 py-4" aria-label="Loading timeline">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="h-20 animate-pulse rounded-2xl border border-white/[0.06] bg-surface/70"
        />
      ))}
    </div>
  );
}

export function UniversePage({
  externalRevision,
  onProgressMutated,
}: UniversePageProps) {
  const { slug } = useParams<{ slug: string }>();
  const universe = getUniverseBySlug(slug);

  const [entries, setEntries] = useState<TimelineEntry[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [state, setState] = useState<UniverseProgressState>(() =>
    readUniverseState(slug ?? '')
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<UniverseTab>('timeline');
  const highlightTimerRef = useRef<number | null>(null);

  // Sync local state whenever route slug changes or external restore/reset happens.
  useEffect(() => {
    if (!universe) return;
    setState(readUniverseState(universe.slug));
  }, [universe, externalRevision]);

  // Dynamically fetch only the selected universe's timeline file.
  useEffect(() => {
    if (!universe) return;
    let cancelled = false;
    setEntries(null);
    setLoadError(false);
    setExpandedId(null);
    setActiveTab('timeline');

    updateRouteSeo({
      title: `${universe.name} Watch Order`,
      description: `${universe.name} (${universe.yearSpan}): ${universe.totalTitles} films, series, and specials in story or release order. ${universe.description}`,
      path: `/universe/${universe.slug}`,
      themeColor: universe.accentColor,
    });
    window.scrollTo({ top: 0, behavior: 'auto' });

    loadUniverseTimeline(universe.slug)
      .then((data) => {
        if (!cancelled) setEntries(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [universe]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const persistState = useCallback(
    (updater: (prev: UniverseProgressState) => UniverseProgressState) => {
      if (!universe) return;
      setState((prev) => {
        const next = updater(prev);
        writeUniverseState(universe.slug, next);
        return next;
      });
      onProgressMutated();
    },
    [universe, onProgressMutated]
  );

  const watchedSet = useMemo(
    () => new Set(state.watchedIds),
    [state.watchedIds]
  );

  // Ordered eras & sagas derived from the chronological timeline
  const { eras, sagas } = useMemo(() => {
    if (!entries) return { eras: [] as string[], sagas: [] as string[] };
    const chronoSorted = [...entries].sort(
      (a, b) => a.chronologicalOrder - b.chronologicalOrder
    );
    const eraSet = new Set<string>();
    const sagaSet = new Set<string>();
    for (const item of chronoSorted) {
      eraSet.add(item.era);
      sagaSet.add(item.saga);
    }
    return {
      eras: Array.from(eraSet),
      sagas: Array.from(sagaSet),
    };
  }, [entries]);

  // Guard against stale saved era/saga labels
  const activeEra =
    state.era !== 'all' && eras.includes(state.era) ? state.era : 'all';
  const activeSaga =
    state.saga !== 'all' && sagas.includes(state.saga) ? state.saga : 'all';

  // Progress HUD metrics (switches smoothly to Essential set when Essential Only is on)
  const hudMetrics = useMemo(() => {
    if (!entries) {
      return {
        watchedCount: Math.min(state.watchedIds.length, universe?.totalTitles ?? 0),
        totalCount: universe?.totalTitles ?? 0,
        remainingMinutes: universe?.totalMinutes ?? 0,
      };
    }

    const scope = state.essentialOnly
      ? entries.filter((entry) => entry.essentialTag === 'essential')
      : entries;

    let watchedCount = 0;
    let remainingMinutes = 0;
    for (const entry of scope) {
      if (watchedSet.has(entry.id)) {
        watchedCount += 1;
      } else {
        remainingMinutes += entry.runtimeMinutes;
      }
    }

    return {
      watchedCount,
      totalCount: scope.length,
      remainingMinutes,
    };
  }, [entries, state.essentialOnly, state.watchedIds.length, universe, watchedSet]);

  // Filtered and sorted entries
  const visibleEntries = useMemo(() => {
    if (!entries) return [];
    const query = state.searchQuery.trim().toLowerCase();

    const filtered = entries.filter((entry) => {
      if (state.essentialOnly && entry.essentialTag !== 'essential') {
        return false;
      }
      if (activeEra !== 'all' && entry.era !== activeEra) {
        return false;
      }
      if (activeSaga !== 'all' && entry.saga !== activeSaga) {
        return false;
      }
      if (query) {
        const haystack =
          `${entry.title} ${entry.era} ${entry.saga} ${entry.synopsis} ${entry.inUniverseDate} ${entry.releaseYear} ${entry.type}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) =>
      state.sortMode === 'chronological'
        ? a.chronologicalOrder - b.chronologicalOrder
        : a.releaseOrder - b.releaseOrder
    );
  }, [entries, state.essentialOnly, activeEra, activeSaga, state.searchQuery, state.sortMode]);

  const nextUnwatchedEntry = useMemo(
    () => visibleEntries.find((entry) => !watchedSet.has(entry.id)),
    [visibleEntries, watchedSet]
  );

  // Full sorted list for "Mark all through #X"
  const fullSortedEntries = useMemo(() => {
    if (!entries) return [];
    return [...entries].sort((a, b) =>
      state.sortMode === 'chronological'
        ? a.chronologicalOrder - b.chronologicalOrder
        : a.releaseOrder - b.releaseOrder
    );
  }, [entries, state.sortMode]);

  // Group visible entries cleanly under Era headers (Chronological) or Decade headers (Release Order)
  const sections = useMemo<TimelineSection[]>(() => {
    if (visibleEntries.length === 0) return [];

    const distinctDecades = new Set(
      visibleEntries.map((entry) => Math.floor(entry.releaseYear / 10) * 10)
    );
    const useDecades =
      state.sortMode === 'release' && distinctDecades.size > 1;
    const grouped = new Map<string, TimelineSection>();

    for (const entry of visibleEntries) {
      const displayOrder =
        state.sortMode === 'chronological'
          ? entry.chronologicalOrder
          : entry.releaseOrder;

      const label =
        state.sortMode === 'chronological'
          ? entry.era
          : useDecades
            ? `${Math.floor(entry.releaseYear / 10) * 10}s`
            : 'Release Order';

      let section = grouped.get(label);
      if (!section) {
        section = { key: label, label, items: [], watchedInSection: 0 };
        grouped.set(label, section);
      }
      section.items.push({ entry, displayOrder });
      if (watchedSet.has(entry.id)) {
        section.watchedInSection += 1;
      }
    }

    return Array.from(grouped.values());
  }, [visibleEntries, state.sortMode, watchedSet]);

  const handleToggleWatched = useCallback(
    (id: string) => {
      persistState((prev) => {
        const exists = prev.watchedIds.includes(id);
        const watchedIds = exists
          ? prev.watchedIds.filter((item) => item !== id)
          : [...prev.watchedIds, id];
        return { ...prev, watchedIds };
      });
    },
    [persistState]
  );

  const handleToggleExpand = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const handleMarkThrough = useCallback(
    (targetId: string) => {
      const targetIndex = fullSortedEntries.findIndex(
        (entry) => entry.id === targetId
      );
      if (targetIndex < 0) return;
      const idsToAdd = fullSortedEntries
        .slice(0, targetIndex + 1)
        .map((entry) => entry.id);

      persistState((prev) => ({
        ...prev,
        watchedIds: Array.from(new Set([...prev.watchedIds, ...idsToAdd])),
      }));
    },
    [fullSortedEntries, persistState]
  );

  const handleSortMode = useCallback(
    (sortMode: SortMode) => {
      persistState((prev) => ({ ...prev, sortMode }));
    },
    [persistState]
  );

  const handleClearFilters = useCallback(() => {
    persistState((prev) => ({
      ...prev,
      era: 'all',
      saga: 'all',
      essentialOnly: false,
      searchQuery: '',
    }));
  }, [persistState]);

  if (!universe) {
    return <NotFoundPage />;
  }

  const handleJumpToNext = () => {
    if (!nextUnwatchedEntry) return;
    setActiveTab('timeline');
    setExpandedId(nextUnwatchedEntry.id);
    setHighlightedId(nextUnwatchedEntry.id);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedId(null);
    }, 2400);

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(`entry-${nextUnwatchedEntry.id}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  };

  const hasFilters =
    activeEra !== 'all' ||
    activeSaga !== 'all' ||
    state.essentialOnly ||
    state.searchQuery.trim().length > 0;

  return (
    <div className="min-h-[calc(100vh-4rem)] pb-24">
      {/* Ambient Hero Header */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <UniverseBannerArt
            accentColor={universe.accentColor}
            motif={universe.artworkMotif}
            seedKey={`${universe.slug}-hero`}
            className="h-full w-full opacity-80"
          />
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(to right, rgba(8,9,12,0.88) 0%, rgba(8,9,12,0.52) 55%, rgba(8,9,12,0.34) 100%)`,
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
          style={{
            background: `linear-gradient(to top, #08090C 0%, rgba(8,9,12,0) 100%)`,
          }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-11 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <UniverseBadge universe={universe} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                    {universe.category}
                  </span>
                  <span className="text-xs tabular-nums text-ink-muted">
                    {universe.yearSpan}
                  </span>
                </div>
                <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                  {universe.name}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
                  {universe.description}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-secondary sm:text-sm">
            <span className="tabular-nums font-medium text-ink">
              {universe.totalTitles} titles
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Clock className="h-4 w-4 text-ink-muted" />
              {formatRuntime(universe.totalMinutes)} total
            </span>
          </div>

          <CountdownBanner universe={universe} />
        </div>
      </section>

      {/* Sticky Mini Progress HUD */}
      <ProgressHud
        universe={universe}
        watchedCount={hudMetrics.watchedCount}
        totalCount={hudMetrics.totalCount}
        remainingMinutes={hudMetrics.remainingMinutes}
        hasNextUnwatched={Boolean(nextUnwatchedEntry)}
        onJumpToNext={handleJumpToNext}
        essentialOnly={state.essentialOnly}
        filteredActive={activeEra !== 'all' || activeSaga !== 'all' || Boolean(state.searchQuery.trim())}
      />

      {/* Controls & Interactive Sections Container */}
      <main className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Universe Section Tab Bar */}
        <nav
          aria-label="Universe sections"
          className="no-scrollbar mb-6 flex items-center gap-2 overflow-x-auto border-b border-white/[0.08] pb-3"
        >
          {(
            [
              { id: 'timeline', label: 'Timeline', Icon: ListOrdered },
              { id: 'planner', label: 'Binge Planner', Icon: CalendarClock },
              {
                id: 'quiz',
                label: 'Quiz & Lore',
                Icon: Trophy,
                badge: hasUniverseQuiz(universe.slug) ? undefined : 'Soon',
              },
              { id: 'share', label: 'Share Card', Icon: ImageIcon },
            ] as const
          ).map(({ id, label, Icon, ...rest }) => {
            const active = activeTab === id;
            const badge = 'badge' in rest ? rest.badge : undefined;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? 'page' : undefined}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:text-sm"
                style={
                  active
                    ? {
                        color: universe.accentColor,
                        borderColor: hexToRgba(universe.accentColor, 0.55),
                        backgroundColor: hexToRgba(universe.accentColor, 0.14),
                      }
                    : {
                        color: '#A1A9BC',
                        borderColor: 'rgba(255,255,255,0.08)',
                        backgroundColor: 'rgba(255,255,255,0.02)',
                      }
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {badge && (
                  <span className="rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {activeTab === 'planner' ? (
          entries ? (
            <Suspense fallback={<TimelineSkeleton />}>
              <BingePlanner
                universe={universe}
                entries={entries}
                watchedIds={watchedSet}
                sortMode={state.sortMode}
                onSortModeChange={handleSortMode}
                onToggleWatched={handleToggleWatched}
              />
            </Suspense>
          ) : (
            <TimelineSkeleton />
          )
        ) : activeTab === 'quiz' ? (
          <Suspense fallback={<TimelineSkeleton />}>
            <UniverseQuiz universe={universe} />
          </Suspense>
        ) : activeTab === 'share' ? (
          entries ? (
            <Suspense fallback={<TimelineSkeleton />}>
              <ShareProgressCard
                universe={universe}
                entries={entries}
                watchedIds={watchedSet}
              />
            </Suspense>
          ) : (
            <TimelineSkeleton />
          )
        ) : (
          <>
        {/* Toolbar: Sort toggle, Essential toggle, Search bar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Chronological vs. Release Order segmented switch */}
            <div
              role="group"
              aria-label="Watch order"
              className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-full border border-white/10 bg-surface p-1"
            >
              {(['chronological', 'release'] as const).map((mode) => {
                const active = state.sortMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleSortMode(mode)}
                    aria-pressed={active}
                    className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-semibold transition-colors duration-200 ${
                      active
                        ? 'bg-[#F4F6FA] text-[#08090C] shadow-sm'
                        : 'text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {mode === 'chronological' ? 'Chronological' : 'Release Order'}
                  </button>
                );
              })}
            </div>

            {/* Essential-Only toggle */}
            <button
              type="button"
              onClick={() =>
                persistState((prev) => ({
                  ...prev,
                  essentialOnly: !prev.essentialOnly,
                }))
              }
              aria-pressed={state.essentialOnly}
              className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                state.essentialOnly
                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                  : 'border-white/10 bg-surface text-ink-secondary hover:border-white/20 hover:text-ink'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Essential Only</span>
            </button>
          </div>

          {/* Search input */}
          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={state.searchQuery}
              onChange={(event) =>
                persistState((prev) => ({
                  ...prev,
                  searchQuery: event.target.value,
                }))
              }
              placeholder="Search titles, eras, years..."
              aria-label="Search timeline"
              className="min-h-[44px] w-full rounded-full border border-white/10 bg-surface py-2 pl-10 pr-11 text-sm text-ink placeholder:text-ink-muted transition-colors focus:border-white/30 focus:bg-surface-raised focus:outline-none"
            />
            {state.searchQuery && (
              <button
                type="button"
                onClick={() =>
                  persistState((prev) => ({ ...prev, searchQuery: '' }))
                }
                aria-label="Clear search"
                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-white/[0.08] hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Era / Saga Filter Chips */}
        {entries && (eras.length > 1 || sagas.length > 1) && (
          <div className="mt-4 space-y-2.5">
            {eras.length > 1 && (
              <div
                className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5"
                role="group"
                aria-label="Filter by era"
              >
                <button
                  type="button"
                  onClick={() => persistState((prev) => ({ ...prev, era: 'all' }))}
                  aria-pressed={activeEra === 'all'}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors ${
                    activeEra === 'all'
                      ? 'border-white/30 bg-white/[0.12] text-ink'
                      : 'border-white/[0.08] bg-transparent text-ink-muted hover:border-white/20 hover:text-ink-secondary'
                  }`}
                >
                  All Eras
                </button>
                {eras.map((era) => {
                  const selected = activeEra === era;
                  return (
                    <button
                      key={era}
                      type="button"
                      onClick={() =>
                        persistState((prev) => ({
                          ...prev,
                          era: selected ? 'all' : era,
                        }))
                      }
                      aria-pressed={selected}
                      className="min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors"
                      style={
                        selected
                          ? {
                              color: universe.accentColor,
                              borderColor: hexToRgba(universe.accentColor, 0.55),
                              backgroundColor: hexToRgba(universe.accentColor, 0.14),
                            }
                          : {
                              color: '#A1A9BC',
                              borderColor: 'rgba(255,255,255,0.08)',
                              backgroundColor: 'transparent',
                            }
                      }
                    >
                      {era}
                    </button>
                  );
                })}
              </div>
            )}

            {sagas.length > 1 && (
              <div
                className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5"
                role="group"
                aria-label="Filter by saga"
              >
                <span className="mr-1 shrink-0 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  Saga
                </span>
                <button
                  type="button"
                  onClick={() => persistState((prev) => ({ ...prev, saga: 'all' }))}
                  aria-pressed={activeSaga === 'all'}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors ${
                    activeSaga === 'all'
                      ? 'border-white/25 bg-white/[0.1] text-ink'
                      : 'border-white/[0.07] bg-transparent text-ink-muted hover:border-white/15 hover:text-ink-secondary'
                  }`}
                >
                  All Sagas
                </button>
                {sagas.map((saga) => {
                  const selected = activeSaga === saga;
                  return (
                    <button
                      key={saga}
                      type="button"
                      onClick={() =>
                        persistState((prev) => ({
                          ...prev,
                          saga: selected ? 'all' : saga,
                        }))
                      }
                      aria-pressed={selected}
                      className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors ${
                        selected
                          ? 'border-white/30 bg-white/[0.14] text-ink'
                          : 'border-white/[0.07] bg-transparent text-ink-muted hover:border-white/15 hover:text-ink-secondary'
                      }`}
                    >
                      {saga}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Active filter readout */}
        {entries && (
          <div className="mt-5 flex items-center justify-between gap-3 border-b border-white/[0.06] pb-3 text-xs text-ink-muted">
            <span className="tabular-nums">
              Showing {visibleEntries.length} of {entries.length}{' '}
              {entries.length === 1 ? 'title' : 'titles'} ·{' '}
              {state.sortMode === 'chronological'
                ? 'In story order'
                : 'In release order'}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="font-medium text-ink-secondary transition-colors hover:text-ink"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Timeline Feed */}
        <div className="mt-5">
          {loadError ? (
            <div className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.06] p-8 text-center">
              <p className="font-display text-lg font-semibold text-ink">
                This timeline could not be opened right now.
              </p>
              <p className="mt-2 text-sm text-ink-secondary">
                Please refresh the page and try again.
              </p>
            </div>
          ) : !entries ? (
            <TimelineSkeleton />
          ) : sections.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-surface/60 px-6 py-12 text-center">
              <p className="font-display text-lg font-semibold text-ink">
                No titles match those filters
              </p>
              <p className="mt-1.5 text-sm text-ink-secondary">
                Try clearing a filter or broadening your search.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-obsidian transition-opacity hover:opacity-90"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {sections.map((section, sectionIdx) => (
                <section key={section.key} aria-label={section.label}>
                  <div className="mb-3 flex items-center justify-between gap-3 sm:pl-12">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: universe.accentColor }}
                        aria-hidden="true"
                      />
                      <h2 className="font-display text-sm font-bold tracking-[0.04em] text-ink-secondary">
                        {section.label}
                      </h2>
                    </div>
                    <span className="tabular-nums text-xs text-ink-muted">
                      {section.watchedInSection}/{section.items.length} watched
                    </span>
                  </div>

                  <div>
                    {section.items.map(({ entry, displayOrder }, itemIdx) => {
                      const isFirstInList =
                        sectionIdx === 0 && itemIdx === 0;
                      const isLastInList =
                        sectionIdx === sections.length - 1 &&
                        itemIdx === section.items.length - 1;

                      return (
                        <TimelineCard
                          key={entry.id}
                          entry={entry}
                          displayOrder={displayOrder}
                          sortMode={state.sortMode}
                          accentColor={universe.accentColor}
                          motif={universe.artworkMotif}
                          monogram={universe.monogram}
                          watched={watchedSet.has(entry.id)}
                          expanded={expandedId === entry.id}
                          isNextUp={nextUnwatchedEntry?.id === entry.id}
                          isHighlighted={highlightedId === entry.id}
                          isFirstInList={isFirstInList}
                          isLastInList={isLastInList}
                          onToggleWatched={handleToggleWatched}
                          onToggleExpand={handleToggleExpand}
                          onMarkThrough={handleMarkThrough}
                        />
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
          </>
        )}
      </main>
    </div>
  );
}
