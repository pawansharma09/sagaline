import type { UniverseCategoryFilter, UniverseMeta } from '../types/universe';

export const CATEGORY_FILTERS: readonly UniverseCategoryFilter[] = [
  'All',
  'Superhero',
  'Sci-Fi',
  'Horror',
  'Fantasy',
  'Bollywood / Indian',
] as const;

/**
 * Single source of truth for the homepage hub and dynamic route allowlist.
 * To add a new universe:
 *   1. Drop a schema-validated JSON file at `src/data/<slug>.json`.
 *   2. Append its UniverseMeta record below.
 *   3. Add `/universe/<slug>` to `public/sitemap.xml`.
 */
export const UNIVERSES: readonly UniverseMeta[] = [
  {
    id: 'uni-mcu',
    slug: 'mcu',
    name: 'Marvel Cinematic Universe',
    tagline: 'From a cave in Afghanistan to the edge of the multiverse.',
    accentColor: '#EF4444',
    totalTitles: 61,
    nextReleaseTitle: 'Avengers: Secret Wars',
    nextReleaseDate: '2027-12-17',
    category: 'Superhero',
    totalMinutes: 10559,
    description:
      'Every film, major series, special presentation, and upcoming chapter across the Infinity and Multiverse Sagas.',
    monogram: 'M',
    yearSpan: '2008 – 2027',
    artworkMotif: 'cosmos',
  },
  {
    id: 'uni-dc',
    slug: 'dc',
    name: 'DC Film Universe',
    tagline: 'Gods, monsters, dark knights, and a bold new chapter.',
    accentColor: '#3B82F6',
    totalTitles: 28,
    nextReleaseTitle: 'Man of Tomorrow',
    nextReleaseDate: '2027-07-09',
    category: 'Superhero',
    totalMinutes: 4682,
    description:
      'The DCEU, The Batman and Joker Elseworlds stories, and Chapter One of the DCU clearly grouped by continuity.',
    monogram: 'DC',
    yearSpan: '2013 – 2028',
    artworkMotif: 'crest',
  },
  {
    id: 'uni-x-men',
    slug: 'x-men',
    name: 'X-Men & Deadpool',
    tagline: 'Two mutant timelines, claws, time resets, and chaos.',
    accentColor: '#FB923C',
    totalTitles: 14,
    nextReleaseTitle: null,
    nextReleaseDate: null,
    category: 'Superhero',
    totalMinutes: 1681,
    description:
      'The original Fox trilogy, First Class reboot timeline, Wolverine solos, and Deadpool crossovers clearly labeled by era.',
    monogram: 'XM',
    yearSpan: '2000 – 2024',
    artworkMotif: 'helix',
  },
  {
    id: 'uni-star-wars',
    slug: 'star-wars',
    name: 'Star Wars',
    tagline: 'A century of Jedi, rebels, rogues, and galactic empires.',
    accentColor: '#FBBF24',
    totalTitles: 28,
    nextReleaseTitle: 'Ahsoka (Season 2)',
    nextReleaseDate: '2027-01-20',
    category: 'Sci-Fi',
    totalMinutes: 11330,
    description:
      'The complete Skywalker Saga interwoven with Clone Wars highlights, Andor, The Mandalorian, Ahsoka, and upcoming releases.',
    monogram: 'SW',
    yearSpan: '1977 – 2027',
    artworkMotif: 'hyperspace',
  },
  {
    id: 'uni-monsterverse',
    slug: 'monsterverse',
    name: 'MonsterVerse',
    tagline: 'Ancient titans, Hollow Earth, and clashes of kings.',
    accentColor: '#22D3EE',
    totalTitles: 8,
    nextReleaseTitle: 'Godzilla x Kong: Supernova',
    nextReleaseDate: '2027-03-26',
    category: 'Sci-Fi',
    totalMinutes: 1535,
    description:
      'Track Godzilla, Kong, and Monarch across seven decades from Skull Island to the depths of the Hollow Earth.',
    monogram: 'MV',
    yearSpan: '2014 – 2027',
    artworkMotif: 'titan',
  },
  {
    id: 'uni-alien',
    slug: 'alien',
    name: 'Alien & Predator',
    tagline: 'Survival horror across three centuries of space and Earth.',
    accentColor: '#10B981',
    totalTitles: 13,
    nextReleaseTitle: 'Untitled Alien: Romulus Sequel',
    nextReleaseDate: null,
    category: 'Sci-Fi',
    totalMinutes: 1806,
    description:
      'Follow the xenomorph encounters and Yautja hunts from 1719 North America to the far future.',
    monogram: 'AX',
    yearSpan: '1979 – Present',
    artworkMotif: 'radar',
  },
  {
    id: 'uni-yrf-spy',
    slug: 'yrf-spy',
    name: 'YRF Spy Universe',
    tagline: 'Covert agents, rogue twists, and global action crossovers.',
    accentColor: '#06B6D4',
    totalTitles: 8,
    nextReleaseTitle: 'Pathaan 2',
    nextReleaseDate: null,
    category: 'Bollywood / Indian',
    totalMinutes: 1065,
    description:
      'Follow Tiger, Kabir, Pathaan, and the new Alpha operatives through RAW and ISI shadow wars in exact release and story order.',
    monogram: 'YR',
    yearSpan: '2012 – 2027',
    artworkMotif: 'crosshair',
  },
  {
    id: 'uni-lcu',
    slug: 'lcu',
    name: 'Lokesh Cinematic Universe',
    tagline: 'Gritty night sieges, ghosts, and one relentless cartel war.',
    accentColor: '#F43F5E',
    totalTitles: 6,
    nextReleaseTitle: 'Benz',
    nextReleaseDate: null,
    category: 'Bollywood / Indian',
    totalMinutes: 484,
    description:
      'Connect Kaithi, Vikram, and Leo alongside confirmed LCU expansions Benz, Kaithi 2, and Vikram 2.',
    monogram: 'LC',
    yearSpan: '2019 – 2028',
    artworkMotif: 'flame',
  },
  {
    id: 'uni-maddock-horror',
    slug: 'maddock-horror',
    name: 'Maddock Horror Comedy',
    tagline: 'Indian folklore, haunted towns, and hilarious crossovers.',
    accentColor: '#E879F9',
    totalTitles: 9,
    nextReleaseTitle: 'Shakti Shalini',
    nextReleaseDate: '2027-03-05',
    category: 'Bollywood / Indian',
    totalMinutes: 835,
    description:
      'Stree, Roohi, Bhediya, Munjya, Stree 2, Thamma, and upcoming supernatural chapters woven into one connected folklore map.',
    monogram: 'MH',
    yearSpan: '2018 – 2027',
    artworkMotif: 'moon',
  },
  {
    id: 'uni-cop-universe',
    slug: 'cop-universe',
    name: 'Rohit Shetty Cop Universe',
    tagline: 'Honest icons, explosive stunts, and Mumbai task forces.',
    accentColor: '#EAB308',
    totalTitles: 5,
    nextReleaseTitle: null,
    nextReleaseDate: null,
    category: 'Bollywood / Indian',
    totalMinutes: 732,
    description:
      'Trace Bajirao Singham, Simmba, and Veer Sooryavanshi from Shivgad straight through the Singham Again ensemble.',
    monogram: 'CU',
    yearSpan: '2011 – 2024',
    artworkMotif: 'badge',
  },
  {
    id: 'uni-conjuring',
    slug: 'conjuring',
    name: 'The Conjuring Universe',
    tagline: 'Case files, cursed relics, and decades of dread.',
    accentColor: '#F97316',
    totalTitles: 11,
    nextReleaseTitle: 'The Conjuring: First Communion',
    nextReleaseDate: '2027-09-10',
    category: 'Horror',
    totalMinutes: 1106,
    description:
      'Trace the Warrens and every haunted spin-off in story order from 1952 through the final reckoning.',
    monogram: 'TC',
    yearSpan: '2013 – 2027',
    artworkMotif: 'lantern',
  },
  {
    id: 'uni-scream',
    slug: 'scream',
    name: 'Scream',
    tagline: 'Sharp meta-horror across thirty years of Woodsboro.',
    accentColor: '#CBD5E1',
    totalTitles: 7,
    nextReleaseTitle: 'Scream 8 (In Production)',
    nextReleaseDate: null,
    category: 'Horror',
    totalMinutes: 808,
    description:
      'One unbroken slasher timeline spanning thirty years of rules, suspects, and survivors.',
    monogram: 'SC',
    yearSpan: '1996 – Present',
    artworkMotif: 'slash',
  },
  {
    id: 'uni-middle-earth',
    slug: 'middle-earth',
    name: 'Middle-earth',
    tagline: 'Forged rings, epic quests, and the fate of kingdoms.',
    accentColor: '#2DD4BF',
    totalTitles: 10,
    nextReleaseTitle: 'The Lord of the Rings: The Hunt for Gollum',
    nextReleaseDate: '2027-12-17',
    category: 'Fantasy',
    totalMinutes: 2226,
    description:
      'Journey from the Second Age forging of the Rings through The Hobbit, The Hunt for Gollum, and The Lord of the Rings.',
    monogram: 'ME',
    yearSpan: '2001 – 2027',
    artworkMotif: 'peaks',
  },
  {
    id: 'uni-wizarding-world',
    slug: 'wizarding-world',
    name: 'Wizarding World',
    tagline: 'Hidden schools, ancient wands, and the fight for magic.',
    accentColor: '#A78BFA',
    totalTitles: 12,
    nextReleaseTitle: 'Harry Potter (Season 1 Finale)',
    nextReleaseDate: '2027-02-14',
    category: 'Fantasy',
    totalMinutes: 2048,
    description:
      'From 1920s New York and the Global Wizarding War to every year at Hogwarts and the new series.',
    monogram: 'WW',
    yearSpan: '2001 – 2027',
    artworkMotif: 'arcane',
  },
] as const;

const UNIVERSE_BY_SLUG = new Map<string, UniverseMeta>(
  UNIVERSES.map((universe) => [universe.slug, universe])
);

export function getUniverseBySlug(slug: string | undefined): UniverseMeta | undefined {
  if (!slug) return undefined;
  return UNIVERSE_BY_SLUG.get(slug.toLowerCase());
}

export function isValidUniverseSlug(slug: string): boolean {
  return UNIVERSE_BY_SLUG.has(slug.toLowerCase());
}
