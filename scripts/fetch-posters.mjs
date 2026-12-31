import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');

const WIKI_API = 'https://en.wikipedia.org/w/api.php';
const USER_AGENT =
  'SagaLinePosterFetcher/1.0 (https://sagaline.app; automated-metadata-sync)';

function isBlockedPosterUrl(url) {
  if (typeof url !== 'string' || !url.startsWith('https://')) return true;
  if (/themoviedb\.org|tmdb\.org/i.test(url)) return true;
  if (/\.svg(\?|$)/i.test(url)) return true;
  if (/\.pdf(\?|$)/i.test(url)) return true;
  if (/Flag_of_|Commons-logo|Wiki_letter|Symbol_|Question_book|Ambox/i.test(url)) {
    return true;
  }
  return false;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanTitleForSearch(title) {
  return String(title)
    .replace(/\s*\(Season[s]?\s*[\d–-]+.*?\)/gi, '')
    .replace(/\s*\(Series\s*·.*?\)/gi, '')
    .replace(/\s*\(Film\)/gi, '')
    .replace(/^Episode\s+[IVX]+:\s*/i, '')
    .replace(/\*/g, '')
    .trim();
}

function buildWikiCandidates(entry) {
  const raw = String(entry.title).trim();
  const base = cleanTitleForSearch(raw);
  const year = entry.releaseYear;
  const list = [];

  if (entry.type === 'series') {
    list.push(`${base} (TV series)`);
    list.push(`${base} (${year} TV series)`);
    list.push(`${base} (miniseries)`);
    list.push(base);
    if (!/star wars/i.test(base) && entry.id.startsWith('sw-')) {
      list.push(`Star Wars: ${base}`);
    }
  } else if (entry.type === 'special') {
    list.push(`${base} (TV special)`);
    list.push(`${base} (film)`);
    list.push(base);
  } else {
    list.push(`${base} (${year} film)`);
    list.push(`${base} (film)`);
    list.push(base);
    if (entry.id.startsWith('sw-')) {
      list.push(`Star Wars: ${base}`);
      list.push(raw);
    }
    if (entry.id.startsWith('me-') && !/lord of the rings|hobbit/i.test(base)) {
      list.push(`The Lord of the Rings: ${base}`);
    }
  }

  return Array.from(new Set(list.filter(Boolean)));
}

async function fetchOmdbPoster(title, releaseYear, type) {
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey) return null;

  const base = cleanTitleForSearch(title);
  const params = new URLSearchParams({
    apikey: apiKey,
    t: base,
    ...(releaseYear ? { y: String(releaseYear) } : {}),
    ...(type === 'series' ? { type: 'series' } : type === 'film' ? { type: 'movie' } : {}),
  });

  try {
    const res = await fetch(`https://www.omdbapi.com/?${params.toString()}`, {
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.Response !== 'True') return null;
    const poster = data.Poster;
    if (!poster || poster === 'N/A' || isBlockedPosterUrl(poster)) return null;
    return poster;
  } catch {
    return null;
  }
}

async function queryWikiPageImage(pageTitles) {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    redirects: '1',
    prop: 'pageimages',
    piprop: 'thumbnail',
    pilicense: 'any',
    pithumbsize: '500',
    titles: pageTitles.join('|'),
  });

  const res = await fetch(`${WIKI_API}?${params.toString()}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data?.query?.pages ?? [];
}

async function searchWikiTitle(query) {
  const params = new URLSearchParams({
    action: 'opensearch',
    format: 'json',
    limit: '3',
    namespace: '0',
    search: query,
  });

  const res = await fetch(`${WIKI_API}?${params.toString()}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data?.[1]) ? data[1] : [];
}

function cleanPosterUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.endsWith('wikimedia.org')) {
      parsed.search = '';
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

function pickBestWikiPoster(pages, candidates) {
  const byTitle = new Map();
  for (const page of pages) {
    if (!page || page.missing || !page.thumbnail?.source) continue;
    const { source, width = 0, height = 0 } = page.thumbnail;
    const cleaned = cleanPosterUrl(source);
    if (isBlockedPosterUrl(cleaned)) continue;
    if (width < 150 || height < 180) continue;
    // Favor vertical/portrait posters; skip ultra-wide landscape banners/logos.
    if (width > height * 1.15) continue;
    byTitle.set(String(page.title).toLowerCase(), cleaned);
  }

  for (const cand of candidates) {
    const hit = byTitle.get(cand.toLowerCase());
    if (hit) return hit;
  }

  const first = byTitle.values().next();
  return first.done ? null : first.value;
}

/**
 * Fetches a verified India-friendly poster URL (OMDb m.media-amazon.com or Wikipedia pageimages).
 * Never uses TMDB.
 */
export async function fetchPosterUrl(entry) {
  // 1. Prefer OMDb when configured
  const omdbPoster = await fetchOmdbPoster(entry.title, entry.releaseYear, entry.type);
  if (omdbPoster) return omdbPoster;

  // 2. Free Wikipedia MediaWiki pageimages fallback (width 500)
  const candidates = buildWikiCandidates(entry);
  try {
    const pages = await queryWikiPageImage(candidates.slice(0, 6));
    const best = pickBestWikiPoster(pages, candidates);
    if (best) return best;
  } catch {
    // Fall through to search fallback.
  }

  // 3. OpenSearch title resolution fallback
  try {
    const base = cleanTitleForSearch(entry.title);
    const searchQuery =
      entry.type === 'series'
        ? `${base} TV series`
        : `${base} ${entry.releaseYear} film`;
    const foundTitles = await searchWikiTitle(searchQuery);
    if (foundTitles.length > 0) {
      const pages = await queryWikiPageImage(foundTitles);
      const best = pickBestWikiPoster(pages, foundTitles);
      if (best) return best;
    }
  } catch {
    // Gracefully return null so UI uses bespoke SVG poster card.
  }

  return null;
}

async function runCli() {
  const args = process.argv.slice(2);
  const force = args.includes('--force');
  const slugIdx = args.indexOf('--slug');
  const onlySlug = slugIdx >= 0 ? args[slugIdx + 1]?.toLowerCase() : null;

  const files = fs
    .readdirSync(DATA_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .filter((f) => !onlySlug || f === `${onlySlug}.json`);

  if (files.length === 0) {
    console.error(`No matching universe JSON file found${onlySlug ? ` for ${onlySlug}` : ''}.`);
    process.exit(1);
  }

  console.log(
    `SagaLine Poster Fetcher · ${files.length} universe(s)` +
      (process.env.OMDB_API_KEY ? ' · OMDb + Wikipedia fallback' : ' · Wikipedia pageimages API') +
      (force ? ' [FORCE]' : '')
  );

  let grandFound = 0;
  let grandTotal = 0;

  for (const file of files) {
    const fullPath = path.join(DATA_DIR, file);
    const entries = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    let fileUpdated = false;
    let foundInFile = 0;

    // Polite batch concurrency (4 at a time) keeps Wikipedia happy while staying fast.
    const BATCH = 4;
    for (let i = 0; i < entries.length; i += BATCH) {
      const slice = entries.slice(i, i + BATCH);
      await Promise.all(
        slice.map(async (entry) => {
          grandTotal += 1;
          if (entry.posterUrl && !force) {
            foundInFile += 1;
            grandFound += 1;
            return;
          }

          const posterUrl = await fetchPosterUrl(entry);
          if (posterUrl) {
            entry.posterUrl = posterUrl;
            foundInFile += 1;
            grandFound += 1;
            fileUpdated = true;
          } else if (force && entry.posterUrl) {
            delete entry.posterUrl;
            fileUpdated = true;
          }
        })
      );
      await sleep(160);
    }

    if (fileUpdated) {
      fs.writeFileSync(fullPath, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');
    }

    console.log(
      `  ✓ ${file.replace(/\.json$/, '').padEnd(18)} ${foundInFile}/${entries.length} posters`
    );
  }

  console.log(`\nDone: ${grandFound}/${grandTotal} entries have verified posterUrl values.`);
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  runCli().catch((err) => {
    console.error('Poster fetcher error:', err);
    process.exit(1);
  });
}
