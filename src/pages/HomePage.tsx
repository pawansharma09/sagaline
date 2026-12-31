import { CheckCircle2, Film } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { UniverseCard } from '../components/UniverseCard';
import { CATEGORY_FILTERS, UNIVERSES } from '../data/registry';
import { updateRouteSeo } from '../lib/seo';
import { readAllUniverseCounts } from '../lib/storage';
import type { UniverseCategoryFilter } from '../types/universe';

interface HomePageProps {
  progressRevision: number;
}

export function HomePage({ progressRevision }: HomePageProps) {
  const [activeCategory, setActiveCategory] =
    useState<UniverseCategoryFilter>('All');

  useEffect(() => {
    updateRouteSeo({
      title: 'SagaLine — Cinematic Watch Orders & Timelines',
      description:
        'Explore every film and series universe in story order or release order, track what you have watched, plan your binge, and pick up right where you left off.',
      path: '/',
    });
  }, []);

  const watchedBySlug = useMemo(() => {
    void progressRevision;
    return readAllUniverseCounts();
  }, [progressRevision]);

  const { totalWatched, startedUniverses, totalCatalogTitles } = useMemo(() => {
    let watched = 0;
    let started = 0;
    let catalog = 0;
    for (const universe of UNIVERSES) {
      const count = watchedBySlug[universe.slug] ?? 0;
      watched += count;
      catalog += universe.totalTitles;
      if (count > 0) started += 1;
    }
    return {
      totalWatched: watched,
      startedUniverses: started,
      totalCatalogTitles: catalog,
    };
  }, [watchedBySlug]);

  const filteredUniverses = useMemo(() => {
    if (activeCategory === 'All') return UNIVERSES;
    return UNIVERSES.filter((universe) => universe.category === activeCategory);
  }, [activeCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<UniverseCategoryFilter, number> = {
      All: UNIVERSES.length,
      Superhero: 0,
      'Sci-Fi': 0,
      Horror: 0,
      Fantasy: 0,
      'Bollywood / Indian': 0,
    };
    for (const universe of UNIVERSES) {
      counts[universe.category] += 1;
    }
    return counts;
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      {/* Editorial Hero */}
      <section className="max-w-3xl animate-fade-up">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1 text-xs font-medium text-ink-secondary">
          <Film className="h-3.5 w-3.5 text-amber-300" />
          <span>
            {UNIVERSES.length} Universes · {totalCatalogTitles} Curated Titles
          </span>
        </div>

        <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
          Every story, in the order it unfolds.
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
          Pick a universe, choose story order or release order, and keep track of
          every film, series, and special you have watched.
        </p>

        {totalWatched > 0 && (
          <div className="mt-6 inline-flex items-center gap-2.5 rounded-full border border-white/[0.1] bg-surface-raised/90 px-4 py-2 text-xs text-ink-secondary sm:text-sm">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>
              <span className="tabular-nums font-semibold text-ink">
                {totalWatched}
              </span>{' '}
              watched across{' '}
              <span className="tabular-nums font-semibold text-ink">
                {startedUniverses}
              </span>{' '}
              {startedUniverses === 1 ? 'universe' : 'universes'}
            </span>
          </div>
        )}
      </section>

      {/* Subtle Category Filter Bar */}
      <section
        aria-label="Filter universes by genre"
        className="mt-10 flex items-center justify-between gap-4 border-b border-white/[0.07] pb-4"
      >
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5">
          {CATEGORY_FILTERS.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                aria-pressed={isActive}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:text-sm ${
                  isActive
                    ? 'border-ink/90 bg-ink text-obsidian shadow-sm'
                    : 'border-white/[0.09] bg-white/[0.03] text-ink-secondary hover:border-white/20 hover:bg-white/[0.07] hover:text-ink'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    isActive ? 'text-obsidian/[0.65]' : 'text-ink-muted'
                  }`}
                >
                  {categoryCounts[category]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Universe Cards Grid */}
      <section className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredUniverses.map((universe, index) => (
          <UniverseCard
            key={universe.id}
            universe={universe}
            watchedCount={watchedBySlug[universe.slug] ?? 0}
            index={index}
          />
        ))}
      </section>

      <footer className="mt-16 border-t border-white/[0.07] pt-8 text-center text-xs text-ink-muted">
        <p>
          Your progress stays right in this browser. Use Save &amp; Restore at any
          time to carry your watchlist to another device.
        </p>
      </footer>
    </main>
  );
}
