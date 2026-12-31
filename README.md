# Moov — Fabric Inventory

Arabic-first inventory management for zebra and curtain fabric rolls.

## Current application
- Responsive dashboard with Arabic/English and light/dark themes.
- Supabase email authentication and shop membership (owner/staff).
- Shared shop data for fabric models, shades, numbered rolls, withdrawals, and activity history.
- Record withdrawals against a selected roll; the database checks available meters atomically.
- Record staff name and optional customer name.
- Edit or delete today's withdrawals only; historical withdrawals remain locked.
- Filter withdrawal totals by today, last 7 days, current month, or a custom date range.
- Export the inventory list as CSV, compatible with spreadsheet applications.
- Fabric remnants/offcuts are intentionally not tracked as stock in this phase. Using an offcut does not create another stock deduction.

## Database and environment
The shared schema is in `supabase/migrations/`. The frontend reads these Vite environment variables:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Use the Supabase publishable key only in the browser. Never expose the `service_role` key or database password. GitHub Actions receives the two Vite values from repository secrets during CI builds.

## Current validation status
The latest GitHub Actions run passed TypeScript checking and the production Vite build. The frontend has been wired to Supabase Auth and the shared tables/RPCs, but a real browser test of registration, owner setup, inventory changes, and two-device synchronization is still required before using Moov as the shop's authoritative stock ledger.

The PWA shell is enabled. Offline inventory entry and offline synchronization are not implemented.

## Staff setup
Email accounts can register/sign in. The first signed-in user creates the shop and becomes its owner. Staff membership is currently managed through the Supabase database; an in-app staff invitation/management screen is not yet implemented.
