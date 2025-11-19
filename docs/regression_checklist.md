# Cool & Fix Regression Checklist

Use this lightweight runbook before each deploy to ensure the Bahamian dispatch flow still works on low-end phones and 3G links.

## 1. Admin Dispatch Happy Path

1. Open `/` on a mobile viewport (Chrome DevTools set to iPhone 14). Confirm route loads via Suspense fallback within 2s on simulated Slow 3G.
2. Submit "Quick Intake" with a new customer and quoted price. Expect toast "Job logged and ready to dispatch" and the job appears at the top of "Active Jobs" with status **New**.
3. Tap **Assign Technician** ➜ pick a tech from the sheet ➜ verify toast "Technician dispatched via WhatsApp" and the job badge switches from **New** to **Scheduled**.
4. Tap **Dispatch** to open the wa.me link. Confirm the message pre-populates address, issue, and landmarks.

## 2. Technician Portal & Proof Flow

1. From the assigned job card, copy the `/tech/:jobId/:token` link and open it in a separate mobile browser session.
2. Tap **Start Job** ➜ ensure status advances to **In Progress**.
3. Upload a compressed photo (<=1.5MB). Verify the spinner text "Compressing and uploading…" appears, then the preview renders.
4. Submit **Send for Review** ➜ confirm admin job switches to **Review** and the proof photo thumbnail displays in the Job Action Sheet.
5. While the job is still waiting on acceptance, tap **Can't take it? Decline job**, provide a 10+ char reason, and submit. Expect:
   - Technician portal shows toast "Dispatcher notified" and the link becomes invalid after refresh (share token rotated).
   - Admin dashboard receives a toast with the decline reason, the job returns to **New**, and `Tech responses` badges update.
6. Repeat acceptance flow (tap **Accept and view contact**). Confirm the admin card now shows an "Accepted" badge with timestamp and the response history logs both the decline and acceptance.

## 3. Admin Photo Approval & Payment

1. Open **Manage Job** ➜ click **Approve photo** ➜ status must change to **Awaiting Payment** and toast "Photo approved".
2. Toggle **Mark payment received** ➜ expect toast "Payment confirmed" and badge on card switches to "Cash collected" with green icon.
3. Refresh the page (⌘R). Confirm the job persists as **Completed** and no duplicate notifications fire.

## 4. Unpaid Aging Alerts

1. Seed a job (via SQL or API) with `payment_received = false` and `created_at` older than 24h.
2. Load the dashboard. Ensure a toast appears: `"1 job(s) unpaid 24h+)` and the filter chip **Unpaid (1 ⚠️)** is highlighted when tapped.

## 5. Offline / Low-Bandwidth Checks

1. Toggle browser DevTools to **Offline** and interact with Technician Portal uploads; confirm the toast "Upload failed, try again" appears instead of crashing.
2. Repeat for Admin status updates; ensure the error toast fires and the UI does not clear selections.

## Notes

- Always test on a touchscreen-sized viewport with high-contrast mode to mirror the island reality.
- When verifying WhatsApp links, it is enough to confirm the browser navigates to `wa.me` with the encoded payload; no need to send real messages during QA.

## 6. Supabase Schema Sanity

1. Run `supabase db reset` locally to replay every migration; ensure the Service Menu rows exist afterward.
2. Apply a fresh migration diff (`supabase db diff`) to confirm no unexpected schema drift before cutting a release.
3. For CI/CD, run `supabase db push --dry-run` to surface conflicts early; deployments should fail fast if migrations aren’t committed.
