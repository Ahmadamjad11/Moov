# Moov — Fabric Inventory

Arabic-first inventory management for zebra and curtain fabric rolls.

## Current prototype
- Responsive dashboard with Arabic/English and light/dark themes.
- Manage fabric models, shades, and individually numbered rolls.
- Record withdrawals against a selected roll and prevent taking more than its available meters.
- Record staff name and optional customer name.
- Edit or delete today's withdrawals only; historical withdrawals remain locked.
- Track remaining meters and withdrawal activity.
- Filter withdrawal totals by today, last 7 days, current month, or a custom date range.
- Export the inventory list as CSV, compatible with spreadsheet applications.
- Fabric remnants/offcuts are intentionally not tracked as stock in this phase. Using an offcut does not create another stock deduction.

## Important storage limitation
This prototype currently stores records in the browser's local storage on the current device and browser. It is **not** a shared multi-user system, has no authentication or server database, and does not synchronize between devices. Do not use it as the shop's authoritative stock ledger until shared database persistence, authentication/permissions, backups, and concurrency-safe stock updates are implemented and tested.

The PWA shell may load as an installed web app, but offline inventory entry and cross-device synchronization are not implemented.

## Validation
A GitHub Actions workflow is included to run `npm run build` on pushes and pull requests. A successful run is required before treating this branch as build-verified.


## Shared database foundation (prepared, not connected yet)
A Supabase/PostgreSQL migration is available at `supabase/migrations/20261231000000_initial_schema.sql`, with setup instructions in `supabase/README.md`. It includes shop membership and row-level security, owner/staff roles, atomic stock-safe withdrawal functions, and the agreed Asia/Amman same-day edit/delete rule.

**Important:** The current React application still uses browser local storage. The migration has not been applied to a live Supabase project, and the frontend is not yet connected to authentication or the database. Do not use the prototype as the authoritative shop ledger until that integration is complete and tested.
