# Supabase setup for Moov

The shared Supabase schema and the React frontend integration are present on the `feature/dashboard-foundation` branch. The frontend has passed the production build, but browser-level and multi-user acceptance testing is still pending.

## 1. Database
1. Create/open the Moov Supabase project.
2. Open **SQL Editor**.
3. Run `migrations/20261231000000_initial_schema.sql`.
4. Run `migrations/20261231010000_activity_insert_policy.sql`.
5. In **Authentication → Providers**, enable Email sign-in and allow new users to sign up.

## 2. Frontend environment
Configure these values as GitHub repository Actions secrets:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

The frontend uses the publishable key. Never put the `service_role` key or database password in browser code, a `VITE_*` variable, or Git.

## 3. First owner
1. Open the app and register using the owner's email and password.
2. If email confirmation is enabled, confirm the email, then sign in.
3. Enter the shop name when prompted. The `create_moov_shop` RPC creates the shop and assigns the signed-in user the `owner` role.

## 4. Staff accounts
Staff can register with their own email. An owner must currently add each existing authenticated user's UUID to `public.shop_members` with the shop ID and role `staff` in Supabase. An in-app invitation and staff-management screen is not implemented yet. Staff can read the shop inventory and record withdrawals; inventory management is controlled by `shops.staff_can_manage_inventory`.

## Database safeguards
- Row-level security isolates every shop's records.
- Roll numbers are unique within a shop (case-insensitive).
- Shade names are unique within a model (case-insensitive).
- Withdrawal RPCs lock the roll row and check available meters in one transaction, preventing simultaneous withdrawals from overspending a roll.
- Only withdrawals dated today in Asia/Amman can be edited or deleted.
- Editing/deleting a same-day withdrawal adjusts stock atomically.
- Offcuts/remnants are intentionally not tracked as separate stock.

## Before operational use
The production build passing confirms compilation, not runtime correctness. Test owner registration, shop creation, inventory creation, withdrawals, same-day edit/delete, and two separate accounts/devices seeing the same stock before relying on Moov for real shop operations.
