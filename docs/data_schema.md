# Database Schema & Relationships

Schema changes live under `supabase/migrations` and are replayed with the Supabase CLI (`supabase db reset`). This keeps local, staging, and production databases aligned, including the seeded Service Menu rows.

## 1. Users (Admins)

id (UUID)

email

password_hash

## 2. Technicians

id (UUID)

name (String)

phone_number (String) - Format: +1242...

trade_type (Enum: 'AC_Technician', 'Plumber', 'Electrician', 'Handyman')

commission_rate (Float) - Default: 0.80 (Tech gets 80%)

active_status (Boolean)

## 3. Customers

id (UUID)

name (String)

phone_number (String)

physical_address (String)

directions_landmarks (Text) - Critical for Bahamian navigation

gate_code (String, nullable)

notes (Text)

## 4. Service_Rates (The "Menu")

id (UUID)

name (String) - e.g., "Standard AC Diagnostic", "Emergency Plumbing Visit"

trade_type (Enum)

base_price (Decimal) - e.g., 80.00

description (Text) - e.g., "Includes travel within city limits and 30 mins inspection."

service_area (String) - e.g., "Nassau City", "Out of Town/East End"

is_active (Boolean) - allows taking a menu item off the board without deleting historical links

Notes:

- Store at least one $0 "On-Site Assessment" row for complex scopes that require an in-person quote.
- trade_type values mirror technician specialties (AC, Plumbing, Electrical, General/Handyman).
- These rows are seeded via migration `20250119090500_service_menu.sql` so every environment starts with the Bahamian rate card.

## 5. Jobs

id (UUID)

customer_id (FK)

technician_id (FK, nullable)

service_rate_id (FK, nullable) - Links to the Standard Rate used

status (Enum: 'New', 'Scheduled', 'In_Progress', 'Review', 'Completed', 'Cancelled')

description (Text)

quoted_price (Decimal) - Populated from Service_Rates but editable

admin_fee (Decimal) - Calculated

tech_payout (Decimal) - Calculated

scheduled_date (Datetime)

photo_proof_url (String, nullable)

payment_received (Boolean)

share_token (Text) - Rotates every time a technician is assigned, powers the magic links.

technician_assigned_at (Datetime, nullable)

technician_accepted (Boolean, default false)

last_decline_reason (Text, nullable)

last_decline_at (Datetime, nullable)

Notes:

- `share_token` + `technician_assigned_at` gate the technician portal until the price is accepted.
- `technician_accepted` flips true only when the `/tech/:jobId/accept` endpoint succeeds; admins see the timer and acceptance badge.
- Declines reset the assignment metadata and capture the technician’s reason for internal visibility.

## 6. Technician_Responses (Acceptance/Decline Log)

id (UUID)

job_id (UUID FK → jobs, cascade delete)

technician_id (UUID FK → technicians, nullable)

response_type (Enum: 'accepted' | 'declined')

reason (Text, required when `response_type = 'declined'`)

response_at (Datetime, default NOW)

Notes:

- Populated automatically whenever a technician taps Accept/Decline in the portal.
- Admin APIs expose a `response_history` array per job so the dashboard can badge repeat declines, show timestamps, and offer one-tap reassignment.
