export type EntryType = 'film' | 'series' | 'special';

export type EssentialTag = 'essential' | 'recommended' | 'optional';

export type EntryStatus = 'released' | 'upcoming';

export type CharacterRole = 'hero' | 'villain' | 'ally' | 'antihero';

export interface KeyCharacter {
  name: string;
  role: CharacterRole;
}

export type SortMode = 'chronological' | 'release';

export type UniverseGenre =
  | 'Superhero'
  | 'Sci-Fi'
  | 'Horror'
  | 'Fantasy'
  | 'Bollywood / Indian';

export type UniverseCategoryFilter = 'All' | UniverseGenre;

export type UniverseMotif =
  | 'cosmos'
  | 'crest'
  | 'hyperspace'
  | 'lantern'
  | 'radar'
  | 'slash'
  | 'peaks'
  | 'arcane'
  | 'crosshair'
  | 'flame'
  | 'moon'
  | 'badge'
  | 'helix'
  | 'titan';

export interface UniverseMeta {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  accentColor: string;
  totalTitles: number;
  nextReleaseTitle: string | null;
  nextReleaseDate: string | null;
  category: UniverseGenre;
  totalMinutes: number;
  description: string;
  monogram: string;
  yearSpan: string;
  artworkMotif: UniverseMotif;
}

export interface TimelineEntry {
  id: string;
  title: string;
  type: EntryType;
  era: string;
  saga: string;
  releaseYear: number;
  inUniverseDate: string;
  runtimeMinutes: number;
  essentialTag: EssentialTag;
  chronologicalOrder: number;
  releaseOrder: number;
  synopsis: string;
  rating: number;
  watchUrl: string;
  status?: EntryStatus;
  posterUrl?: string;
  keyCharacters?: KeyCharacter[];
}

export interface UniverseProgressState {
  watchedIds: string[];
  sortMode: SortMode;
  era: string;
  saga: string;
  essentialOnly: boolean;
  searchQuery: string;
  updatedAt: string;
}

export interface BackupUniverseRecord {
  watchedIds: string[];
  sortMode: SortMode;
  era?: string;
  saga?: string;
  essentialOnly?: boolean;
  updatedAt?: string;
}

export interface ProgressBackupPayload {
  version: 1;
  exportedAt: string;
  universes: Record<string, BackupUniverseRecord>;
}
