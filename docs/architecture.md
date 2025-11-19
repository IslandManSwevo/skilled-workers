# Cool & Fix Service Dispatch CRM

## Guiding Principles

- Prioritize mobile-first, high-contrast UI for both admin and technicians using sunlight-readable palettes.
- Favor manual admin actions and WhatsApp deep links over complex automation.
- Keep bundle sizes and payloads light; compress uploads and use polling instead of sockets.
- Protect commissions by revealing minimal customer contact info on the technician portal.

## High-Level Architecture

```text
root/
├─ server/ (Node.js + Express + PostgreSQL + TypeScript)
│  ├─ src/db (pool + SQL helpers)
│  ├─ src/routes (admin + technician APIs)
│  ├─ src/services (job, customer, technician logic)
│  └─ uploads/ (compressed proof-of-work images served to admins)
├─ web/ (Vite + React + Tailwind + shadcn/ui)
│  ├─ src/pages (Admin dashboard, Technician portal)
│  ├─ src/components (cards, sheets, forms)
│  └─ public/
└─ supabase/ (config.toml + timestamped SQL migrations managed via Supabase CLI)
```

## Data Model Highlights

- `technicians.commission_rate` defaults to 0.8. Admin fee = `quoted_price * (1 - commission_rate)`.
- Jobs store `share_token` for technician magic links, track `technician_assigned_at`, and include `photo_proof_url` for uploads.
- Customer `directions_landmarks` is treated as required and must be surfaced on every job card.
- `service_rates` powers the locked “Menu” pricing (seeded via migrations) so dispatch quotes consistent rates.
- `technician_responses` records every accept/decline with timestamps + reasons; admins consume this history to keep commissions protected and quickly reassign stalled jobs.

## API Surface (server)

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Sanity check for uptime dashboards. |
| GET | `/financials?from=&to=` | Aggregate revenue, payouts, net profit. |
| GET/POST | `/customers` | List/create customers with Bahamian-specific fields. |
| GET/POST/PATCH | `/technicians` | Manage roster and commission rules. |
| GET | `/jobs` | Filterable job list grouped by status. |
| POST | `/jobs` | Admin intake form submission (create job + optional customer). |
| POST | `/jobs/:id/assign` | Attach technician, recompute payouts, emit WhatsApp payload preview. |
| PATCH | `/jobs/:id` | Update status, payment flag. |
| GET | `/jobs/:id/tech-view?token=` | Lightweight technician payload. |
| POST | `/jobs/:id/photo` | Technician proof-of-work upload (multer → sharp → object storage/local disk). |
| POST | `/tech/:jobId/accept` | Technician acknowledges the fixed payout; logs acceptance in `technician_responses`. |
| POST | `/tech/:jobId/decline` | Technician declines with a reason; logs the event and frees the job for reassignment. |

## Frontend Routes

- `/` – Admin dashboard
  - Quick Intake card, Dispatch board (status columns), WhatsApp shortcuts.
  - Monthly financial bar and technician availability pills.
- `/tech/:jobId/:token` – Technician portal
  - Large typography summary + upload CTA; forced upload before completion.

## Client-Side Data Flow

- `@tanstack/react-query` handles polling each ~30s instead of websockets.
- Mutations optimistically update local state to keep admin responsive even on 3G.
- `browser-image-compression` reduces uploads before sending to `/photo` endpoint.
- Admin dashboard ingests `response_history` to show badges/toasts when technicians decline or delay acceptance.

## WhatsApp Deep Links

- `wa.me/<phone>?text=<encoded>` for customers and technicians.
- Message templates centralised in `web/src/utils/whatsapp.ts` to keep copy consistent and emphasize Bahamian context.

## Security & Access

- Admin requests include `X-Admin-Key` header matched against `ADMIN_API_KEY` env, avoiding password UIs.
- Technician portal requires share token per job; tokens rotate when reassigning technicians.
- Proof photos stored under `/uploads` with randomised filenames; static express middleware serves thumbnails only to admins.

## Offline/Low Bandwidth Considerations

- UI ships critical CSS via Tailwind + shadcn, ~40KB gzipped bundle target.
- Minimal dependencies; icons from `lucide-react` tree-shaken.
- Technician portal caches last job payload in `localStorage` to survive brief outages.

## Testing Strategy

- Backend: `vitest` unit + supertest for route smoke checks (plus `supabase db reset` in CI to guarantee schema drift is caught).
- Frontend: `vitest` + `@testing-library/react` for intake form, acceptance gate, technician decline flow.
- Shared `npm run verify` orchestrates `npm run build` in both apps for CI, after migrations run.
