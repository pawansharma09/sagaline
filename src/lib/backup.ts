import { UNIVERSES, isValidUniverseSlug } from '../data/registry';
import type {
  BackupUniverseRecord,
  ProgressBackupPayload,
  SortMode,
} from '../types/universe';
import {
  getAllSavedUniverseStates,
  readUniverseState,
  writeUniverseState,
} from './storage';

const HASH_PREFIX = '#backup=';

export function buildBackupPayload(): ProgressBackupPayload {
  const states = getAllSavedUniverseStates();
  const universes: Record<string, BackupUniverseRecord> = {};

  for (const universe of UNIVERSES) {
    const state = states[universe.slug];
    const hasCustomSort = state.sortMode !== 'chronological';
    const hasWatched = state.watchedIds.length > 0;
    const hasFilters =
      state.era !== 'all' || state.saga !== 'all' || state.essentialOnly;

    if (hasWatched || hasCustomSort || hasFilters) {
      universes[universe.slug] = {
        watchedIds: state.watchedIds,
        sortMode: state.sortMode,
        era: state.era,
        saga: state.saga,
        essentialOnly: state.essentialOnly,
        updatedAt: state.updatedAt,
      };
    }
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    universes,
  };
}

export function summarizeBackup(payload: ProgressBackupPayload): {
  totalWatched: number;
  universeCount: number;
} {
  let totalWatched = 0;
  let universeCount = 0;

  for (const [slug, record] of Object.entries(payload.universes)) {
    if (!isValidUniverseSlug(slug)) continue;
    universeCount += 1;
    totalWatched += record.watchedIds.length;
  }

  return { totalWatched, universeCount };
}

export function validateBackupPayload(input: unknown): ProgressBackupPayload | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  if (obj.version !== 1 || !obj.universes || typeof obj.universes !== 'object') {
    return null;
  }

  const universes: Record<string, BackupUniverseRecord> = {};
  for (const [slug, rawRecord] of Object.entries(
    obj.universes as Record<string, unknown>
  )) {
    const normalizedSlug = slug.toLowerCase();
    if (!isValidUniverseSlug(normalizedSlug)) continue;
    if (!rawRecord || typeof rawRecord !== 'object') continue;
    const record = rawRecord as Record<string, unknown>;

    const watchedIds = Array.isArray(record.watchedIds)
      ? Array.from(
          new Set(
            record.watchedIds.filter(
              (id): id is string => typeof id === 'string' && id.trim().length > 0
            )
          )
        )
      : [];

    const sortMode: SortMode =
      record.sortMode === 'release' ? 'release' : 'chronological';

    universes[normalizedSlug] = {
      watchedIds,
      sortMode,
      era: typeof record.era === 'string' && record.era.trim() ? record.era : 'all',
      saga: typeof record.saga === 'string' && record.saga.trim() ? record.saga : 'all',
      essentialOnly: Boolean(record.essentialOnly),
      updatedAt:
        typeof record.updatedAt === 'string'
          ? record.updatedAt
          : new Date().toISOString(),
    };
  }

  return {
    version: 1,
    exportedAt:
      typeof obj.exportedAt === 'string'
        ? obj.exportedAt
        : new Date().toISOString(),
    universes,
  };
}

export function applyBackupPayload(
  payload: ProgressBackupPayload,
  mode: 'merge' | 'replace'
): void {
  for (const universe of UNIVERSES) {
    const incoming = payload.universes[universe.slug];
    if (mode === 'replace') {
      if (incoming) {
        writeUniverseState(universe.slug, {
          watchedIds: incoming.watchedIds,
          sortMode: incoming.sortMode,
          era: incoming.era ?? 'all',
          saga: incoming.saga ?? 'all',
          essentialOnly: incoming.essentialOnly ?? false,
          searchQuery: '',
          updatedAt: new Date().toISOString(),
        });
      } else {
        writeUniverseState(universe.slug, {
          watchedIds: [],
          sortMode: 'chronological',
          era: 'all',
          saga: 'all',
          essentialOnly: false,
          searchQuery: '',
          updatedAt: new Date().toISOString(),
        });
      }
      continue;
    }

    if (!incoming) continue;
    const current = readUniverseState(universe.slug);
    const mergedWatched = Array.from(
      new Set([...current.watchedIds, ...incoming.watchedIds])
    );
    writeUniverseState(universe.slug, {
      ...current,
      watchedIds: mergedWatched,
      sortMode: incoming.sortMode,
      updatedAt: new Date().toISOString(),
    });
  }
}

export function downloadBackupFile(): string {
  const payload = buildBackupPayload();
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `sagaline-progress-${dateStamp}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window
    .btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(input.length / 4) * 4, '=');
  const binary = window.atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

interface CompactBackup {
  v: 1;
  u: Record<string, [string[], 'c' | 'r']>;
}

export async function createShareableBackupUrl(): Promise<string> {
  const payload = buildBackupPayload();
  const compact: CompactBackup = { v: 1, u: {} };

  for (const [slug, record] of Object.entries(payload.universes)) {
    compact.u[slug] = [
      record.watchedIds,
      record.sortMode === 'release' ? 'r' : 'c',
    ];
  }

  const encoded = new TextEncoder().encode(JSON.stringify(compact));
  let token = '';

  if (typeof CompressionStream !== 'undefined') {
    try {
      const stream = new Blob([encoded])
        .stream()
        .pipeThrough(new CompressionStream('deflate-raw'));
      const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
      token = `z.${bytesToBase64Url(compressed)}`;
    } catch {
      token = `p.${bytesToBase64Url(encoded)}`;
    }
  } else {
    token = `p.${bytesToBase64Url(encoded)}`;
  }

  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}${HASH_PREFIX}${token}`;
}

export async function parseBackupFromHash(
  hash: string
): Promise<ProgressBackupPayload | null> {
  if (!hash.startsWith(HASH_PREFIX)) return null;
  const rawToken = hash.slice(HASH_PREFIX.length).trim();
  if (!rawToken) return null;

  try {
    let jsonText = '';

    if (rawToken.startsWith('z.')) {
      if (typeof DecompressionStream === 'undefined') return null;
      const bytes = base64UrlToBytes(rawToken.slice(2));
      const buffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer;
      const stream = new Blob([buffer])
        .stream()
        .pipeThrough(new DecompressionStream('deflate-raw'));
      const decompressed = await new Response(stream).arrayBuffer();
      jsonText = new TextDecoder().decode(decompressed);
    } else if (rawToken.startsWith('p.')) {
      const bytes = base64UrlToBytes(rawToken.slice(2));
      jsonText = new TextDecoder().decode(bytes);
    } else {
      const bytes = base64UrlToBytes(rawToken);
      jsonText = new TextDecoder().decode(bytes);
    }

    const parsed: unknown = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;

    // Handle compact share format { v: 1, u: { slug: [ids, 'c'|'r'] } }
    if (obj.v === 1 && obj.u && typeof obj.u === 'object') {
      const universes: Record<string, BackupUniverseRecord> = {};
      for (const [slug, tuple] of Object.entries(
        obj.u as Record<string, unknown>
      )) {
        if (!isValidUniverseSlug(slug) || !Array.isArray(tuple)) continue;
        const ids = Array.isArray(tuple[0])
          ? tuple[0].filter((id): id is string => typeof id === 'string')
          : [];
        const sortMode: SortMode = tuple[1] === 'r' ? 'release' : 'chronological';
        universes[slug.toLowerCase()] = {
          watchedIds: Array.from(new Set(ids)),
          sortMode,
        };
      }
      return validateBackupPayload({
        version: 1,
        exportedAt: new Date().toISOString(),
        universes,
      });
    }

    // Fallback for full backup object encoded directly in hash
    return validateBackupPayload(parsed);
  } catch {
    return null;
  }
}

export function clearBackupHash(): void {
  if (typeof window === 'undefined') return;
  if (window.location.hash.startsWith(HASH_PREFIX)) {
    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, '', cleanUrl);
  }
}
