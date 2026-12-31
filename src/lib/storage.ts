import { UNIVERSES, isValidUniverseSlug } from '../data/registry';
import type { SortMode, UniverseProgressState } from '../types/universe';

const KEY_PREFIX = 'sagaline:universe:';

export function getStorageKey(slug: string): string {
  return `${KEY_PREFIX}${slug.toLowerCase()}`;
}

export function createDefaultUniverseState(): UniverseProgressState {
  return {
    watchedIds: [],
    sortMode: 'chronological',
    era: 'all',
    saga: 'all',
    essentialOnly: false,
    searchQuery: '',
    updatedAt: new Date(0).toISOString(),
  };
}

function isValidSortMode(value: unknown): value is SortMode {
  return value === 'chronological' || value === 'release';
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item === 'string' && item.trim().length > 0 && !seen.has(item)) {
      seen.add(item);
      result.push(item);
    }
  }
  return result;
}

export function readUniverseState(slug: string): UniverseProgressState {
  if (typeof window === 'undefined') {
    return createDefaultUniverseState();
  }

  try {
    const raw = window.localStorage.getItem(getStorageKey(slug));
    if (!raw) return createDefaultUniverseState();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return createDefaultUniverseState();
    }
    const record = parsed as Record<string, unknown>;
    return {
      watchedIds: sanitizeStringArray(record.watchedIds),
      sortMode: isValidSortMode(record.sortMode) ? record.sortMode : 'chronological',
      era: typeof record.era === 'string' && record.era.trim() ? record.era : 'all',
      saga: typeof record.saga === 'string' && record.saga.trim() ? record.saga : 'all',
      essentialOnly: Boolean(record.essentialOnly),
      searchQuery: typeof record.searchQuery === 'string' ? record.searchQuery : '',
      updatedAt:
        typeof record.updatedAt === 'string'
          ? record.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return createDefaultUniverseState();
  }
}

export function writeUniverseState(
  slug: string,
  state: UniverseProgressState
): void {
  if (typeof window === 'undefined') return;
  if (!isValidUniverseSlug(slug)) return;

  try {
    const payload: UniverseProgressState = {
      ...state,
      watchedIds: sanitizeStringArray(state.watchedIds),
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(getStorageKey(slug), JSON.stringify(payload));
  } catch {
    // Ignore quota or private-browsing storage restrictions gracefully.
  }
}

export function resetUniverseWatched(slug: string): UniverseProgressState {
  const current = readUniverseState(slug);
  const next: UniverseProgressState = {
    ...current,
    watchedIds: [],
    updatedAt: new Date().toISOString(),
  };
  writeUniverseState(slug, next);
  return next;
}

export function resetAllProgress(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const universe of UNIVERSES) {
      window.localStorage.removeItem(getStorageKey(universe.slug));
    }
  } catch {
    // Ignore storage access errors.
  }
}

export function readAllUniverseCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const universe of UNIVERSES) {
    const state = readUniverseState(universe.slug);
    counts[universe.slug] = Math.min(state.watchedIds.length, universe.totalTitles);
  }
  return counts;
}

export function getAllSavedUniverseStates(): Record<string, UniverseProgressState> {
  const map: Record<string, UniverseProgressState> = {};
  for (const universe of UNIVERSES) {
    map[universe.slug] = readUniverseState(universe.slug);
  }
  return map;
}
