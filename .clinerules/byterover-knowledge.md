# Byterover Knowledge Log

## 2025-11-19

- CI now provisions a Postgres 15 service and runs `supabase db reset --db-url ... --no-seed` followed by `supabase db push --dry-run` to surface schema drift every push/PR. Node 20 is installed once per job and both server and web builds run after migrations.
- Technician assignment sheet benefits from surfacing `job.response_history` declines; filtering server data client-side keeps the UI lightweight while giving dispatchers immediate context.
- CI also supports a staging Supabase dry-run: the workflow reads `SUPABASE_STAGING_DATABASE_URL` (stored as a GitHub secret) inside the staging drift step and skips automatically if the secret is missing, keeping forked PRs safe while main protects real environments.
- Added a `scripts/install-supabase-cli.ps1` helper so Windows users can download the latest Supabase CLI tarball, extract `supabase.exe`, and optionally add the install directory to their user PATH without needing npm.
