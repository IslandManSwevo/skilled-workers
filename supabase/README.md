# Supabase Migrations

This folder tracks the production database schema with the Supabase CLI.

## Prerequisites

1. Install the Supabase CLI. On Windows, run `scripts/install-supabase-cli.ps1 -AddToPath` to download the latest release, extract `supabase.exe`, and optionally append the install folder to your user PATH. On other platforms install via `npm i -g supabase` or your preferred package manager. After installation, run `supabase version` to confirm it is on your PATH.
2. Log in with `supabase login` and create a project (`supabase projects create ...`) or use an existing one.
3. Update `config.toml` with your real `project_ref`, API URLs, and bucket settings.

## Applying Migrations Locally

```bash
supabase start
supabase db reset
```

`supabase db reset` replays everything in `supabase/migrations` so the local database matches production. Notable files:

- `20250119090500_service_menu.sql` – seeds the baseline rate card.
- `20250119091000_acceptance_flow.sql` – adds assignment timestamps + decline columns.
- `20250119092000_technician_responses.sql` – creates the accept/decline log and backfills legacy data.

## Creating New Migrations

```bash
# edit your SQL, then capture a diff
supabase db diff --schema public --use-migra --file ./supabase/migrations/$(date +%Y%m%d%H%M%S)_change.sql
```

Review the generated SQL, commit it, then run `supabase db reset` to verify.

## Deploying to Supabase

```bash
supabase db push
```

This command applies all pending migrations to the project referenced in `config.toml`. Keep backend code changes and migrations in the same PR to avoid drift.

## CI Integration

- The GitHub Actions workflow (`.github/workflows/ci.yml`) now runs migrations against an ephemeral Postgres container and then performs a dry-run push against your staging Supabase instance.
- Add a repository or environment secret named `SUPABASE_STAGING_DATABASE_URL` containing the staging connection string (e.g., `postgresql://user:pass@db.supabase.co:5432/postgres`).
- Without the secret, the staging dry-run step skips automatically so forked PRs remain green while main branch builds still guard against schema drift.
