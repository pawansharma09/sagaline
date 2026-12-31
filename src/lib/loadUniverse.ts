import { isValidUniverseSlug } from '../data/registry';
import type { TimelineEntry } from '../types/universe';

const cache = new Map<string, TimelineEntry[]>();

export async function loadUniverseTimeline(slug: string): Promise<TimelineEntry[]> {
  const normalized = slug.toLowerCase();
  if (!isValidUniverseSlug(normalized)) {
    throw new Error(`Unknown universe: ${slug}`);
  }

  const cached = cache.get(normalized);
  if (cached) {
    return cached;
  }

  const module = (await import(`../data/${normalized}.json`)) as {
    default: TimelineEntry[];
  };
  const entries = module.default;
  cache.set(normalized, entries);
  return entries;
}
