# SagaLine

A zero-backend, dark-cinematic multi-universe watch-order and timeline tracker built with Vite, React, TypeScript, and Tailwind CSS — ready for instant static deployment on Vercel via GitHub.

## Highlights

- **Strict Universal Schema** (`src/types/universe.ts`) for `UniverseMeta` and `TimelineEntry`
- **Lazy-Loaded Universe Data** — each universe timeline in `src/data/<slug>.json` is dynamically imported only when you open `/universe/:slug`, keeping the initial homepage bundle lean
- **Local Persistence & Portable Backups** — progress, sort order, and filters are saved per universe in `localStorage`, with JSON export/import and compact shareable URL-hash backup links
- **Curated Watch Experience** — 8 universes across Superhero, Sci-Fi, Horror, and Fantasy, featuring a sticky progress HUD, Chronological vs. Release Order toggle, Era/Saga chips, Essential-Only mode, search, expandable timeline cards, and direct "Where to Watch" links
- **Vercel Ready** — includes `vercel.json` SPA rewrite rules plus `@vercel/analytics` and `@vercel/speed-insights`

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Adding a New Universe

1. Create `src/data/<slug>.json` matching `TimelineEntry[]` from `src/types/universe.ts`.
2. Add its `UniverseMeta` summary entry to `UNIVERSES` in `src/data/registry.ts`.

No router or loader changes are required — Vite automatically splits the new JSON file into its own lazy chunk.
