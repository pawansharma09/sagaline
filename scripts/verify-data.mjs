import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const QUIZ_DIR = path.join(DATA_DIR, 'quizzes');
const REGISTRY_PATH = path.join(DATA_DIR, 'registry.ts');
const SITEMAP_PATH = path.join(ROOT, 'public', 'sitemap.xml');

const REQUIRED_FIELDS = [
  'id',
  'title',
  'type',
  'era',
  'saga',
  'releaseYear',
  'inUniverseDate',
  'runtimeMinutes',
  'essentialTag',
  'chronologicalOrder',
  'releaseOrder',
  'synopsis',
  'rating',
  'watchUrl',
];

const VALID_TYPES = new Set(['film', 'series', 'special']);
const VALID_TAGS = new Set(['essential', 'recommended', 'optional']);
const VALID_STATUSES = new Set(['released', 'upcoming']);
const VALID_ROLES = new Set(['hero', 'villain', 'ally', 'antihero']);
const VALID_DIFFICULTIES = new Set(['rookie', 'fan', 'expert']);

const errors = [];
const warnings = [];

function fail(message) {
  errors.push(message);
}

function isValidHttpUrl(value) {
  if (typeof value !== 'string' || value.trim().length === 0) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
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

function parseRegistryEntries(source) {
  const entries = [];
  const blockRegex = /\{[^{}]*slug:\s*'([^']+)'[^{}]*\}/g;
  let match;
  while ((match = blockRegex.exec(source)) !== null) {
    const block = match[0];
    const slug = match[1];
    const titlesMatch = block.match(/totalTitles:\s*(\d+)/);
    const minutesMatch = block.match(/totalMinutes:\s*(\d+)/);
    const dateMatch = block.match(/nextReleaseDate:\s*(?:'([^']+)'|(null))/);
    entries.push({
      slug,
      totalTitles: titlesMatch ? Number(titlesMatch[1]) : null,
      totalMinutes: minutesMatch ? Number(minutesMatch[1]) : null,
      nextReleaseDate: dateMatch ? dateMatch[1] ?? null : undefined,
    });
  }
  return entries;
}

// 1. Load registry and sitemap
const registrySource = fs.readFileSync(REGISTRY_PATH, 'utf8');
const registryEntries = parseRegistryEntries(registrySource);
const registryMap = new Map();

for (const entry of registryEntries) {
  if (registryMap.has(entry.slug)) {
    fail(`registry.ts: duplicate universe slug "${entry.slug}"`);
  }
  if (entry.nextReleaseDate !== undefined && entry.nextReleaseDate !== null) {
    if (!isValidIsoDate(entry.nextReleaseDate)) {
      fail(
        `registry.ts [${entry.slug}]: invalid nextReleaseDate "${entry.nextReleaseDate}"`
      );
    }
  }
  registryMap.set(entry.slug, entry);
}

const sitemapText = fs.existsSync(SITEMAP_PATH)
  ? fs.readFileSync(SITEMAP_PATH, 'utf8')
  : '';
if (!sitemapText) {
  fail('public/sitemap.xml is missing or empty');
}

// 2. Discover and validate universe JSON files
const jsonFiles = fs
  .readdirSync(DATA_DIR)
  .filter((name) => name.endsWith('.json'))
  .sort();

const globalIds = new Set();
const dataSlugs = new Set();
let totalTitlesAll = 0;

for (const fileName of jsonFiles) {
  const slug = fileName.replace(/\.json$/, '');
  dataSlugs.add(slug);
  const fullPath = path.join(DATA_DIR, fileName);

  let entries;
  try {
    entries = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  } catch (err) {
    fail(`${fileName}: invalid JSON (${err.message})`);
    continue;
  }

  if (!Array.isArray(entries) || entries.length === 0) {
    fail(`${fileName}: expected a non-empty array of TimelineEntry objects`);
    continue;
  }

  if (!registryMap.has(slug)) {
    fail(`${fileName}: slug "${slug}" is missing from src/data/registry.ts`);
  }

  if (sitemapText && !sitemapText.includes(`/universe/${slug}<`)) {
    fail(`public/sitemap.xml: missing route /universe/${slug}`);
  }

  const localIds = new Set();
  const chronoSet = new Set();
  const releaseSet = new Set();
  let minutesSum = 0;

  for (let idx = 0; idx < entries.length; idx += 1) {
    const entry = entries[idx];
    const label = `${fileName}[${idx}] (${entry?.id ?? 'no-id'})`;

    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      fail(`${label}: entry must be an object`);
      continue;
    }

    for (const field of REQUIRED_FIELDS) {
      if (!(field in entry) || entry[field] === undefined || entry[field] === null) {
        fail(`${label}: missing required field "${field}"`);
      }
    }

    for (const textField of ['id', 'title', 'era', 'saga', 'inUniverseDate', 'synopsis']) {
      if (typeof entry[textField] !== 'string' || entry[textField].trim().length === 0) {
        fail(`${label}: field "${textField}" must be a non-empty string`);
      }
    }

    if (typeof entry.id === 'string') {
      if (localIds.has(entry.id)) {
        fail(`${label}: duplicate local ID "${entry.id}"`);
      }
      if (globalIds.has(entry.id)) {
        fail(`${label}: duplicate global ID "${entry.id}" across universes`);
      }
      localIds.add(entry.id);
      globalIds.add(entry.id);
    }

    if (!VALID_TYPES.has(entry.type)) {
      fail(`${label}: invalid type "${entry.type}"`);
    }
    if (!VALID_TAGS.has(entry.essentialTag)) {
      fail(`${label}: invalid essentialTag "${entry.essentialTag}"`);
    }
    if (entry.status !== undefined && !VALID_STATUSES.has(entry.status)) {
      fail(`${label}: invalid status "${entry.status}"`);
    }

    if (
      typeof entry.releaseYear !== 'number' ||
      !Number.isInteger(entry.releaseYear) ||
      entry.releaseYear < 1900 ||
      entry.releaseYear > 2100
    ) {
      fail(`${label}: invalid releaseYear "${entry.releaseYear}"`);
    }

    if (
      typeof entry.runtimeMinutes !== 'number' ||
      !Number.isInteger(entry.runtimeMinutes) ||
      entry.runtimeMinutes < 0
    ) {
      fail(`${label}: runtimeMinutes must be a non-negative integer (got ${entry.runtimeMinutes})`);
    } else if (entry.status !== 'upcoming' && entry.runtimeMinutes === 0) {
      fail(`${label}: released entry cannot have runtimeMinutes = 0`);
    } else {
      minutesSum += entry.runtimeMinutes;
    }

    if (
      typeof entry.rating !== 'number' ||
      !Number.isFinite(entry.rating) ||
      entry.rating < 0 ||
      entry.rating > 10
    ) {
      fail(`${label}: rating must be between 0 and 10 (got ${entry.rating})`);
    }

    if (!isValidHttpUrl(entry.watchUrl)) {
      fail(`${label}: invalid watchUrl "${entry.watchUrl}"`);
    }

    if (entry.posterUrl !== undefined) {
      if (!isValidHttpUrl(entry.posterUrl)) {
        fail(`${label}: invalid posterUrl "${entry.posterUrl}"`);
      } else if (/themoviedb\.org|tmdb\.org/i.test(entry.posterUrl)) {
        fail(`${label}: TMDB posterUrl is not permitted ("${entry.posterUrl}")`);
      }
    }

    if (entry.keyCharacters !== undefined) {
      if (!Array.isArray(entry.keyCharacters)) {
        fail(`${label}: keyCharacters must be an array`);
      } else {
        for (const ch of entry.keyCharacters) {
          if (!ch || typeof ch.name !== 'string' || !ch.name.trim()) {
            fail(`${label}: keyCharacters entry missing valid name`);
          }
          if (!ch || !VALID_ROLES.has(ch.role)) {
            fail(`${label}: keyCharacters entry has invalid role "${ch?.role}"`);
          }
        }
      }
    }

    if (!Number.isInteger(entry.chronologicalOrder) || entry.chronologicalOrder < 1) {
      fail(`${label}: invalid chronologicalOrder "${entry.chronologicalOrder}"`);
    } else if (chronoSet.has(entry.chronologicalOrder)) {
      fail(`${label}: duplicate chronologicalOrder ${entry.chronologicalOrder}`);
    } else {
      chronoSet.add(entry.chronologicalOrder);
    }

    if (!Number.isInteger(entry.releaseOrder) || entry.releaseOrder < 1) {
      fail(`${label}: invalid releaseOrder "${entry.releaseOrder}"`);
    } else if (releaseSet.has(entry.releaseOrder)) {
      fail(`${label}: duplicate releaseOrder ${entry.releaseOrder}`);
    } else {
      releaseSet.add(entry.releaseOrder);
    }
  }

  for (let i = 1; i <= entries.length; i += 1) {
    if (!chronoSet.has(i)) {
      fail(`${fileName}: chronologicalOrder sequence missing ${i}`);
    }
    if (!releaseSet.has(i)) {
      fail(`${fileName}: releaseOrder sequence missing ${i}`);
    }
  }

  const reg = registryMap.get(slug);
  if (reg) {
    if (reg.totalTitles !== entries.length) {
      fail(
        `registry.ts [${slug}]: totalTitles=${reg.totalTitles} does not match ${fileName} count=${entries.length}`
      );
    }
    if (reg.totalMinutes !== minutesSum) {
      fail(
        `registry.ts [${slug}]: totalMinutes=${reg.totalMinutes} does not match ${fileName} sum=${minutesSum}`
      );
    }
  }

  totalTitlesAll += entries.length;
  console.log(
    `  ✓ ${slug.padEnd(18)} ${String(entries.length).padStart(2)} titles · ${String(minutesSum).padStart(5)} min`
  );
}

for (const slug of registryMap.keys()) {
  if (!dataSlugs.has(slug)) {
    fail(`registry.ts: slug "${slug}" has no matching src/data/${slug}.json`);
  }
}

// 3. Validate optional quiz JSON files
let quizCount = 0;
if (fs.existsSync(QUIZ_DIR)) {
  const quizFiles = fs
    .readdirSync(QUIZ_DIR)
    .filter((name) => name.endsWith('.json'))
    .sort();

  for (const fileName of quizFiles) {
    const slug = fileName.replace(/\.json$/, '');
    const fullPath = path.join(QUIZ_DIR, fileName);
    let quiz;
    try {
      quiz = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    } catch (err) {
      fail(`quizzes/${fileName}: invalid JSON (${err.message})`);
      continue;
    }

    if (!registryMap.has(slug)) {
      fail(`quizzes/${fileName}: slug "${slug}" not found in registry.ts`);
    }
    if (quiz.slug !== slug) {
      fail(`quizzes/${fileName}: slug field "${quiz.slug}" does not match filename`);
    }
    if (!Array.isArray(quiz.loreQuestions) || quiz.loreQuestions.length < 1) {
      fail(`quizzes/${fileName}: loreQuestions must be a non-empty array`);
    } else {
      const qIds = new Set();
      for (const q of quiz.loreQuestions) {
        if (qIds.has(q.id)) fail(`quizzes/${fileName}: duplicate question id "${q.id}"`);
        qIds.add(q.id);
        if (!Array.isArray(q.options) || q.options.length !== 4) {
          fail(`quizzes/${fileName} [${q.id}]: must have exactly 4 options`);
        }
        if (![0, 1, 2, 3].includes(q.correctIndex)) {
          fail(`quizzes/${fileName} [${q.id}]: invalid correctIndex ${q.correctIndex}`);
        }
        if (!VALID_DIFFICULTIES.has(q.difficulty)) {
          fail(`quizzes/${fileName} [${q.id}]: invalid difficulty "${q.difficulty}"`);
        }
        if (typeof q.explanation !== 'string' || !q.explanation.trim()) {
          fail(`quizzes/${fileName} [${q.id}]: missing explanation`);
        }
      }
    }

    if (!Array.isArray(quiz.personalityResults) || quiz.personalityResults.length < 2) {
      fail(`quizzes/${fileName}: need at least 2 personalityResults`);
    } else {
      const resultIds = new Set(quiz.personalityResults.map((r) => r.id));
      for (const pq of quiz.personalityQuestions ?? []) {
        for (const opt of pq.options ?? []) {
          if (!resultIds.has(opt.resultId)) {
            fail(
              `quizzes/${fileName} [${pq.id}]: option references unknown resultId "${opt.resultId}"`
            );
          }
        }
      }
    }

    quizCount += 1;
    console.log(
      `  ✓ quiz:${slug.padEnd(13)} ${quiz.loreQuestions.length} lore · ${(quiz.personalityQuestions ?? []).length} personality`
    );
  }
}

if (warnings.length > 0) {
  console.warn('\nWarnings:');
  for (const w of warnings) console.warn(`  ! ${w}`);
}

if (errors.length > 0) {
  console.error(`\nData verification FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}

console.log(
  `\nData verification passed: ${jsonFiles.length} universes, ${totalTitlesAll} titles, ${quizCount} quizzes.`
);
