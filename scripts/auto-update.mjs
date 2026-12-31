import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchPosterUrl } from './fetch-posters.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const REGISTRY_PATH = path.join(DATA_DIR, 'registry.ts');
const CONFIG_PATH = path.join(__dirname, 'universes-config.json');

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-4-hydrogen';
const WIKI_API = 'https://en.wikipedia.org/w/api.php';
const WIKI_USER_AGENT =
  'SagaLineAutoUpdater/1.0 (https://sagaline.app; automated-weekly-sync)';

const VALID_TYPES = new Set(['film', 'series', 'special']);
const VALID_TAGS = new Set(['essential', 'recommended', 'optional']);
const VALID_STATUSES = new Set(['released', 'upcoming']);

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const VERIFY_SOURCES_ONLY = args.includes('--check-sources');
const slugFlagIdx = args.indexOf('--slug');
const ONLY_SLUG =
  slugFlagIdx >= 0 && args[slugFlagIdx + 1]
    ? args[slugFlagIdx + 1].toLowerCase()
    : null;

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function normalizeKey(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function sanitizeId(slug, title) {
  const cleanTitle = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return `${slug}-${cleanTitle || 'entry'}`;
}

function buildJustWatchUrl(title) {
  return `https://www.justwatch.com/us/search?q=${encodeURIComponent(title)}`;
}

function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function parseRegistrySlugs(source) {
  const slugs = [];
  const regex = /slug:\s*'([^']+)'/g;
  let match;
  while ((match = regex.exec(source)) !== null) {
    slugs.push(match[1]);
  }
  return slugs;
}

/**
 * Fetches compact wikitext from the free Wikipedia MediaWiki API (never TMDB).
 */
async function fetchWikipediaExtract(pageTitle) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    redirects: '1',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main',
    titles: pageTitle,
  });

  const url = `${WIKI_API}?${params.toString()}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': WIKI_USER_AGENT },
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Wikipedia HTTP ${response.status} for "${pageTitle}"`);
  }

  const data = await response.json();
  const page = data?.query?.pages?.[0];
  if (!page || page.missing) {
    throw new Error(`Wikipedia page missing: "${pageTitle}"`);
  }

  const content = page.revisions?.[0]?.slots?.main?.content ?? '';
  if (!content) {
    throw new Error(`Empty Wikipedia content for "${pageTitle}"`);
  }

  // Keep relevant film/series/release sections compact to stay well inside free-tier limits.
  const trimmed = extractRelevantSections(content, 24000);
  return {
    title: page.title ?? pageTitle,
    wikitext: trimmed,
  };
}

function extractRelevantSections(wikitext, maxChars) {
  const sectionPattern =
    /^(==+)\s*(films?|filmograph|movies?|television|series|future|upcoming|release|chronolog|timeline|projects?|in development|installments?|phase\s*\d|chapter|slate).*?$/gim;

  const chunks = [];
  let match;
  while ((match = sectionPattern.exec(wikitext)) !== null) {
    const start = match.index;
    const level = match[1].length;
    const rest = wikitext.slice(start + match[0].length);
    const nextHeadingRe = new RegExp(`^={1,${level}}[^=]`, 'm');
    const nextMatch = nextHeadingRe.exec(rest);
    const end = nextMatch ? start + match[0].length + nextMatch.index : wikitext.length;
    chunks.push(wikitext.slice(start, end));
  }

  const joined = chunks.join('\n\n');
  const combined =
    joined.length >= 1500 ? joined : wikitext.slice(0, maxChars);

  return combined.length > maxChars
    ? `${combined.slice(0, maxChars)}\n... [truncated]`
    : combined;
}

/**
 * Optional OMDb API lookup (only runs if OMDB_API_KEY env var is provided).
 * Used strictly to enrich runtimeMinutes and rating on new or newly released entries.
 */
async function enrichFromOmdb(title, releaseYear) {
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey) return null;

  const params = new URLSearchParams({
    apikey: apiKey,
    t: title,
    ...(releaseYear ? { y: String(releaseYear) } : {}),
  });

  try {
    const response = await fetch(`https://www.omdbapi.com/?${params.toString()}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return null;
    const payload = await response.json();
    if (payload.Response !== 'True') return null;

    const runtimeMatch =
      typeof payload.Runtime === 'string'
        ? payload.Runtime.match(/(\d+)\s*min/i)
        : null;
    const ratingVal = Number.parseFloat(payload.imdbRating);

    return {
      runtimeMinutes: runtimeMatch ? Number.parseInt(runtimeMatch[1], 10) : null,
      rating:
        Number.isFinite(ratingVal) && ratingVal >= 0 && ratingVal <= 10
          ? ratingVal
          : null,
    };
  } catch {
    return null;
  }
}

function buildGeminiPrompt(slug, existingEntries, wikiSources, today) {
  const compactExisting = existingEntries.map((entry) => ({
    id: entry.id,
    title: entry.title,
    type: entry.type,
    era: entry.era,
    saga: entry.saga,
    releaseYear: entry.releaseYear,
    status: entry.status ?? 'released',
    runtimeMinutes: entry.runtimeMinutes,
    chronologicalOrder: entry.chronologicalOrder,
    releaseOrder: entry.releaseOrder,
  }));

  const sourceBlock = wikiSources
    .map((src) => `### Wikipedia: ${src.title}\n${src.wikitext}`)
    .join('\n\n---\n\n');

  return `You are a strict cinema timeline data verifier updating the "${slug}" universe JSON for SagaLine.
Today's UTC date is ${today}.

Compare the Wikipedia source tables below against our existing entries and return STRICT JSON ONLY matching this exact shape:
{
  "newEntries": [
    {
      "id": "optional-kebab-id",
      "title": "Exact Title",
      "type": "film" | "series" | "special",
      "era": "Matching existing era or clean new era label",
      "saga": "Matching existing saga or clean new saga label",
      "releaseYear": 2027,
      "inUniverseDate": "e.g. 2027 (Upcoming) or exact in-story date",
      "runtimeMinutes": 0,
      "essentialTag": "essential" | "recommended" | "optional",
      "synopsis": "Concise 1-sentence spoiler-free synopsis.",
      "rating": 0,
      "status": "released" | "upcoming",
      "insertAfterChronoId": "existing-entry-id or null to append"
    }
  ],
  "updatedEntries": [
    {
      "id": "existing-entry-id",
      "releaseYear": 2027,
      "runtimeMinutes": 124,
      "status": "released" | "upcoming",
      "inUniverseDate": "optional updated date label",
      "synopsis": "ONLY include if transitioning status from upcoming -> released"
    }
  ],
  "nextRelease": {
    "title": "Confirmed next major upcoming title",
    "date": "YYYY-MM-DD"
  }
}

Strict rules:
1. NEVER delete existing entries or duplicate an entry already in Existing Entries (check alternate punctuation/subtitles).
2. Return ONLY officially confirmed films, major series, or specials — ignore rumors, fan speculation, video games, books, or minor shorts.
3. For unreleased entries (release date > ${today}), set "status": "upcoming", "runtimeMinutes": 0, and "rating": 0. Do NOT invent runtimes or ratings.
4. For "updatedEntries", ONLY include an entry if a verified fact changed (e.g., an upcoming entry released, releaseYear shifted, or verified official runtime changed). Do NOT rewrite synopses of already-released entries.
5. Set "nextRelease" to null unless a verified future release date strictly after ${today} is explicitly confirmed in the Wikipedia text.
6. If nothing changed, return { "newEntries": [], "updatedEntries": [], "nextRelease": null }.

Existing Entries (${compactExisting.length}):
${JSON.stringify(compactExisting)}

Wikipedia Source Material:
${sourceBlock}`;
}

async function callGeminiModel(model, prompt, apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(
      `Gemini ${model} HTTP ${response.status}: ${bodyText.slice(0, 220)}`
    );
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText || typeof rawText !== 'string') {
    throw new Error(`Gemini ${model} returned empty content`);
  }

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  const parsed = JSON.parse(cleaned);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(`Gemini ${model} returned non-object JSON`);
  }

  return parsed;
}

async function callGeminiWithFallback(prompt, apiKey) {
  try {
    return {
      model: PRIMARY_MODEL,
      payload: await callGeminiModel(PRIMARY_MODEL, prompt, apiKey),
    };
  } catch (primaryErr) {
    console.warn(
      `  ! Primary model (${PRIMARY_MODEL}) failed: ${primaryErr.message}`
    );
    console.warn(`  ! Falling back to ${FALLBACK_MODEL}...`);
    return {
      model: FALLBACK_MODEL,
      payload: await callGeminiModel(FALLBACK_MODEL, prompt, apiKey),
    };
  }
}

function reindexContiguous(entries) {
  const chronoSorted = [...entries].sort(
    (a, b) => a.chronologicalOrder - b.chronologicalOrder
  );
  chronoSorted.forEach((entry, index) => {
    entry.chronologicalOrder = index + 1;
  });

  const releaseSorted = [...entries].sort((a, b) => {
    if (a.releaseYear !== b.releaseYear) return a.releaseYear - b.releaseYear;
    return a.releaseOrder - b.releaseOrder;
  });
  releaseSorted.forEach((entry, index) => {
    entry.releaseOrder = index + 1;
  });

  return chronoSorted;
}

function sanitizeNewEntry(raw, slug, existingIds, existingTitleKeys, existingEntries) {
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null;

  const titleKey = normalizeKey(raw.title);
  if (!titleKey || existingTitleKeys.has(titleKey)) return null;

  if (!VALID_TYPES.has(raw.type)) return null;
  if (!VALID_TAGS.has(raw.essentialTag)) return null;

  const status = VALID_STATUSES.has(raw.status) ? raw.status : 'upcoming';
  const releaseYear = Number.isInteger(raw.releaseYear) ? raw.releaseYear : null;
  if (releaseYear === null || releaseYear < 1900 || releaseYear > 2100) return null;

  const runtimeMinutes =
    status === 'upcoming'
      ? 0
      : Number.isInteger(raw.runtimeMinutes) && raw.runtimeMinutes > 0
        ? raw.runtimeMinutes
        : 0;
  // Never merge a supposedly released entry with missing runtime (prevents verify-data failure).
  if (status === 'released' && runtimeMinutes <= 0) return null;

  const synopsis =
    typeof raw.synopsis === 'string' && raw.synopsis.trim().length > 10
      ? raw.synopsis.trim()
      : null;
  if (!synopsis) return null;

  let id =
    typeof raw.id === 'string' && /^[a-z0-9-]+$/.test(raw.id)
      ? raw.id
      : sanitizeId(slug, raw.title);
  if (existingIds.has(id)) {
    let suffix = 2;
    while (existingIds.has(`${id}-${suffix}`)) suffix += 1;
    id = `${id}-${suffix}`;
  }

  const rating =
    status === 'upcoming'
      ? 0
      : typeof raw.rating === 'number' &&
          Number.isFinite(raw.rating) &&
          raw.rating >= 0 &&
          raw.rating <= 10
        ? Number(raw.rating.toFixed(1))
        : 0;

  const lastExisting = existingEntries[existingEntries.length - 1];
  const anchor = raw.insertAfterChronoId
    ? existingEntries.find((entry) => entry.id === raw.insertAfterChronoId)
    : null;
  const targetChrono = anchor
    ? anchor.chronologicalOrder + 0.5
    : existingEntries.length + 1;

  const watchUrl = isValidHttpUrl(raw.watchUrl)
    ? raw.watchUrl
    : buildJustWatchUrl(raw.title.trim());

  return {
    id,
    title: raw.title.trim(),
    type: raw.type,
    era:
      typeof raw.era === 'string' && raw.era.trim()
        ? raw.era.trim()
        : lastExisting?.era ?? 'New Releases',
    saga:
      typeof raw.saga === 'string' && raw.saga.trim()
        ? raw.saga.trim()
        : lastExisting?.saga ?? 'Ongoing Saga',
    releaseYear,
    inUniverseDate:
      typeof raw.inUniverseDate === 'string' && raw.inUniverseDate.trim()
        ? raw.inUniverseDate.trim()
        : status === 'upcoming'
          ? `${releaseYear} (Upcoming)`
          : String(releaseYear),
    runtimeMinutes,
    essentialTag: raw.essentialTag,
    chronologicalOrder: targetChrono,
    releaseOrder: existingEntries.length + 1000,
    synopsis,
    rating,
    watchUrl,
    status,
  };
}

function applySafeMerge(slug, existingEntries, modelPayload) {
  const merged = existingEntries.map((entry) => ({ ...entry }));
  const byId = new Map(merged.map((entry) => [entry.id, entry]));
  const existingIds = new Set(byId.keys());
  const existingTitleKeys = new Set(merged.map((entry) => normalizeKey(entry.title)));

  let addedCount = 0;
  let updatedCount = 0;

  // 1. Safe-merge updates (NEVER delete; NEVER overwrite curated synopses unless upcoming -> released).
  const rawUpdates = Array.isArray(modelPayload.updatedEntries)
    ? modelPayload.updatedEntries
    : [];

  for (const upd of rawUpdates) {
    if (!upd || typeof upd !== 'object' || typeof upd.id !== 'string') continue;
    const target = byId.get(upd.id);
    if (!target) continue;

    const wasUpcoming = target.status === 'upcoming';
    let changed = false;

    if (
      Number.isInteger(upd.releaseYear) &&
      upd.releaseYear >= 1900 &&
      upd.releaseYear <= 2100 &&
      upd.releaseYear !== target.releaseYear
    ) {
      target.releaseYear = upd.releaseYear;
      changed = true;
    }

    if (
      VALID_STATUSES.has(upd.status) &&
      upd.status !== target.status &&
      // Only allow forward transition (upcoming -> released) automatically.
      wasUpcoming &&
      upd.status === 'released'
    ) {
      target.status = 'released';
      changed = true;

      if (
        typeof upd.synopsis === 'string' &&
        upd.synopsis.trim().length > 10 &&
        upd.synopsis.trim() !== target.synopsis
      ) {
        target.synopsis = upd.synopsis.trim();
      }
    }

    if (
      Number.isInteger(upd.runtimeMinutes) &&
      upd.runtimeMinutes > 0 &&
      (target.status === 'released' || (wasUpcoming && upd.status === 'released')) &&
      upd.runtimeMinutes !== target.runtimeMinutes
    ) {
      target.runtimeMinutes = upd.runtimeMinutes;
      changed = true;
    }

    if (
      typeof upd.inUniverseDate === 'string' &&
      upd.inUniverseDate.trim() &&
      wasUpcoming &&
      upd.inUniverseDate.trim() !== target.inUniverseDate
    ) {
      target.inUniverseDate = upd.inUniverseDate.trim();
      changed = true;
    }

    // Protect existing released entries from incomplete updates.
    if (target.status === 'released' && target.runtimeMinutes <= 0) {
      target.status = 'upcoming';
    }

    if (changed) updatedCount += 1;
  }

  // 2. Append strictly validated new entries.
  const rawNew = Array.isArray(modelPayload.newEntries)
    ? modelPayload.newEntries
    : [];

  for (const candidate of rawNew) {
    const clean = sanitizeNewEntry(
      candidate,
      slug,
      existingIds,
      existingTitleKeys,
      merged
    );
    if (!clean) continue;
    merged.push(clean);
    existingIds.add(clean.id);
    existingTitleKeys.add(normalizeKey(clean.title));
    addedCount += 1;
  }

  const finalEntries =
    addedCount > 0 || updatedCount > 0 ? reindexContiguous(merged) : existingEntries;

  // 3. Only accept nextRelease if a verified future YYYY-MM-DD date exists.
  let nextRelease = null;
  const candidateNext = modelPayload.nextRelease;
  if (
    candidateNext &&
    typeof candidateNext === 'object' &&
    typeof candidateNext.title === 'string' &&
    candidateNext.title.trim().length > 0 &&
    isValidIsoDate(candidateNext.date) &&
    candidateNext.date > todayIso()
  ) {
    nextRelease = {
      title: candidateNext.title.trim(),
      date: candidateNext.date,
    };
  }

  return {
    entries: finalEntries,
    addedCount,
    updatedCount,
    nextRelease,
  };
}

function updateRegistryBlock(registrySource, slug, totalTitles, totalMinutes, nextRelease) {
  const escapedSlug = slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const blockRe = new RegExp(`(\\{[^{}]*slug:\\s*'${escapedSlug}'[^{}]*\\})`);
  const match = registrySource.match(blockRe);
  if (!match) return registrySource;

  let block = match[1];
  block = block.replace(/totalTitles:\s*\d+/, `totalTitles: ${totalTitles}`);
  block = block.replace(/totalMinutes:\s*\d+/, `totalMinutes: ${totalMinutes}`);

  if (nextRelease) {
    const safeTitle = nextRelease.title.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    block = block.replace(
      /nextReleaseTitle:\s*(?:'(?:\\'|[^'])*'|null)/,
      `nextReleaseTitle: '${safeTitle}'`
    );
    block = block.replace(
      /nextReleaseDate:\s*(?:'[^']*'|null)/,
      `nextReleaseDate: '${nextRelease.date}'`
    );
  }

  return registrySource.replace(match[1], block);
}

async function main() {
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  let registrySource = fs.readFileSync(REGISTRY_PATH, 'utf8');
  const registrySlugs = parseRegistrySlugs(registrySource);

  const targetSlugs = ONLY_SLUG
    ? registrySlugs.filter((slug) => slug === ONLY_SLUG)
    : registrySlugs;

  if (targetSlugs.length === 0) {
    console.error(`No matching universe slug found${ONLY_SLUG ? `: ${ONLY_SLUG}` : ''}.`);
    process.exit(1);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!VERIFY_SOURCES_ONLY && !apiKey) {
    console.error(
      'GEMINI_API_KEY is not set. Set GEMINI_API_KEY (or pass --check-sources to test Wikipedia fetches only).'
    );
    process.exit(1);
  }

  const today = todayIso();
  console.log(
    `SagaLine Auto-Updater (${today}) · ${targetSlugs.length} universe(s)` +
      (DRY_RUN ? ' [DRY RUN]' : '') +
      (VERIFY_SOURCES_ONLY ? ' [CHECK SOURCES ONLY]' : '') +
      (process.env.OMDB_API_KEY ? ' · OMDb enabled' : '')
  );

  let anyFileChanged = false;
  let totalAdded = 0;
  let totalUpdated = 0;

  for (const slug of targetSlugs) {
    const uniConfig = config[slug];
    if (!uniConfig || !Array.isArray(uniConfig.wikipediaPages) || uniConfig.wikipediaPages.length === 0) {
      console.warn(`  ! Skipping ${slug}: missing wikipediaPages in scripts/universes-config.json`);
      continue;
    }

    const dataPath = path.join(DATA_DIR, `${slug}.json`);
    if (!fs.existsSync(dataPath)) {
      console.warn(`  ! Skipping ${slug}: missing src/data/${slug}.json`);
      continue;
    }

    console.log(`\n→ Checking ${slug}...`);

    // 1. Fetch Wikipedia source tables
    const wikiSources = [];
    for (const pageTitle of uniConfig.wikipediaPages) {
      try {
        const src = await fetchWikipediaExtract(pageTitle);
        wikiSources.push(src);
        console.log(`  · Fetched Wikipedia: "${src.title}" (${src.wikitext.length} chars)`);
      } catch (err) {
        console.warn(`  ! Wikipedia fetch skipped for "${pageTitle}": ${err.message}`);
      }
    }

    if (wikiSources.length === 0) {
      console.warn(`  ! Skipping ${slug}: no Wikipedia source material retrieved.`);
      continue;
    }

    if (VERIFY_SOURCES_ONLY) {
      continue;
    }

    // 2. Compare via Gemini (primary -> fallback)
    const existingEntries = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    const prompt = buildGeminiPrompt(slug, existingEntries, wikiSources, today);

    let modelResult;
    try {
      modelResult = await callGeminiWithFallback(prompt, apiKey);
      console.log(`  · Analyzed via ${modelResult.model}`);
    } catch (err) {
      console.warn(`  ! Gemini analysis failed for ${slug}: ${err.message}`);
      continue;
    }

    // 3. Optional OMDb cross-verification on new or newly released entries only
    const rawNew = Array.isArray(modelResult.payload.newEntries)
      ? modelResult.payload.newEntries
      : [];
    const rawUpd = Array.isArray(modelResult.payload.updatedEntries)
      ? modelResult.payload.updatedEntries
      : [];

    if (process.env.OMDB_API_KEY) {
      for (const item of [...rawNew, ...rawUpd]) {
        if (item?.status === 'released' && item?.title) {
          const omdb = await enrichFromOmdb(item.title, item.releaseYear);
          if (omdb?.runtimeMinutes) item.runtimeMinutes = omdb.runtimeMinutes;
          if (omdb?.rating !== null && omdb?.rating !== undefined) {
            item.rating = omdb.rating;
          }
        }
      }
    }

    // 4. Safe-merge
    const merged = applySafeMerge(slug, existingEntries, modelResult.payload);

    // 4b. Auto-fetch verified posterUrl for any entry missing one (OMDb -> Wikipedia fallback, never TMDB)
    let postersAdded = 0;
    for (const entry of merged.entries) {
      if (!entry.posterUrl && !DRY_RUN) {
        const poster = await fetchPosterUrl(entry);
        if (poster) {
          entry.posterUrl = poster;
          postersAdded += 1;
        }
      }
    }

    const minutesSum = merged.entries.reduce((sum, entry) => sum + entry.runtimeMinutes, 0);

    if (
      merged.addedCount === 0 &&
      merged.updatedCount === 0 &&
      postersAdded === 0 &&
      !merged.nextRelease
    ) {
      console.log(`  ✓ ${slug}: no verified changes.`);
      continue;
    }

    console.log(
      `  ✓ ${slug}: +${merged.addedCount} added, ~${merged.updatedCount} updated, ${postersAdded} poster(s)` +
        (merged.nextRelease
          ? `, next release → ${merged.nextRelease.title} (${merged.nextRelease.date})`
          : '')
    );

    totalAdded += merged.addedCount;
    totalUpdated += merged.updatedCount;

    if (!DRY_RUN) {
      if (merged.addedCount > 0 || merged.updatedCount > 0 || postersAdded > 0) {
        fs.writeFileSync(
          dataPath,
          `${JSON.stringify(merged.entries, null, 2)}\n`,
          'utf8'
        );
        anyFileChanged = true;
      }

      const nextRegistry = updateRegistryBlock(
        registrySource,
        slug,
        merged.entries.length,
        minutesSum,
        merged.nextRelease
      );
      if (nextRegistry !== registrySource) {
        registrySource = nextRegistry;
        anyFileChanged = true;
      }
    }
  }

  if (!VERIFY_SOURCES_ONLY && !DRY_RUN && anyFileChanged) {
    fs.writeFileSync(REGISTRY_PATH, registrySource, 'utf8');
    console.log(
      `\nUpdated src/data/ (+${totalAdded} added, ~${totalUpdated} updated). Run npm run verify-data next.`
    );
  } else {
    console.log('\nDone. No files modified.');
  }
}

main().catch((err) => {
  console.error('Fatal auto-update error:', err);
  process.exit(1);
});
