# Supabase setup for Moov

This migration creates the first shared PostgreSQL schema. It does not connect the React app automatically; frontend authentication and API wiring are a separate implementation step.

## 1. Create a free Supabase project
1. Create a project in Supabase.
2. Open **SQL Editor**.
3. Run the complete migration in `migrations/20261231000000_initial_schema.sql`.
4. In **Authentication → Providers**, enable Email sign-in.

## 2. Create the first shop owner
1. Register the owner's account through Supabase Auth (the app's sign-in screen will be added in the next integration step, or create the user in the Supabase dashboard for initial setup).
2. Once the user exists, call the `create_moov_shop` RPC while authenticated, passing the shop name. The creator is assigned the `owner` role automatically.

Do not put the Supabase `service_role` key in the browser or in a Vite `VITE_*` variable.

## 3. Staff accounts
An owner can add an existing authenticated user to `shop_members` with role `staff`. The owner can enable `staff_can_manage_inventory` on the shop to allow staff to add/edit inventory master data (models, shades and rolls). Otherwise staff can read inventory and record withdrawals.

## Database safeguards included
- Every record belongs to a shop; row-level security isolates shops.
- Roll numbers are unique within a shop (case-insensitive).
- Shade names are unique within a model (case-insensitive).
- Withdrawal RPCs lock the roll row and check available meters inside one transaction, preventing two simultaneous staff withdrawals from overspending the same roll.
- Historical withdrawals cannot be edited or deleted; only withdrawals dated today in Asia/Amman can be changed.
- Changing/deleting a same-day withdrawal restores/deducts the relevant roll balance atomically.
- Offcuts/remnants are intentionally not tracked as separate stock.

## Not yet complete
The current React screens still use browser local storage. They are not yet connected to Supabase Auth or these tables/RPCs. Until that integration and multi-user testing are complete, this schema is a prepared backend foundation, not a live system. Do not enter operational shop stock into the current browser-only prototype.
