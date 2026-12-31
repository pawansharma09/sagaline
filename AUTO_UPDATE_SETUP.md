# Autonomous Weekly Content Updater Setup

SagaLine includes a zero-cost GitHub Actions updater ([auto-update.yml](.github/workflows/auto-update.yml) + [auto-update.mjs](scripts/auto-update.mjs)) that runs every **Sunday at 02:00 UTC** and only commits/pushes to `main` (triggering a Vercel auto-deploy) when verified data changes are found.

## Required GitHub Repository Secrets

Go to **GitHub → Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | **Yes** | Google Gemini Developer API key used by `gemini-3.5-flash-lite` (with automatic fallback to `gemini-4-hydrogen`). Free tier works cleanly for weekly runs. |
| `OMDB_API_KEY` | Optional | Cross-checks exact `runtimeMinutes` and IMDb rating on newly added or newly released titles (TMDB is never used). |

## Enable Workflow Push Permissions

Go to **GitHub → Settings → Actions → General → Workflow permissions**, select **Read and write permissions**, and save. This allows the bot to push verified `src/data/` updates to `main`.

## Manual Testing

- **From GitHub:** Open **Actions → Weekly Content Update → Run workflow**. You can optionally enter a single slug (e.g., `mcu` or `yrf-spy`) and toggle `dry_run` to preview changes safely without pushing.
- **Locally:**
  - Verify Wikipedia source pages resolve: `node scripts/auto-update.mjs --check-sources`
  - Dry-run one universe with Gemini: `GEMINI_API_KEY=... node scripts/auto-update.mjs --slug mcu --dry-run`

## Safety Guarantees

- **Never deletes** existing timeline entries.
- **Never overwrites** manually curated synopses unless an entry transitions from `upcoming` → `released`.
- **Only updates** `nextReleaseTitle` / `nextReleaseDate` in `src/data/registry.ts` when a verified future `YYYY-MM-DD` date exists.
- Runs `npm run verify-data` and `npm run build` before committing — if either fails, nothing is pushed.
- Commit messages intentionally omit `[skip ci]` so Vercel deploys automatically only when `src/data/` actually changes.
