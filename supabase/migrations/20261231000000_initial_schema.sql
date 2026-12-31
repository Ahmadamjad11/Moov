-- Moov initial shared-database schema (Supabase / PostgreSQL)
-- Apply this file in the Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  staff_can_manage_inventory boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.shop_members (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','staff')),
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);

create table if not exists public.fabric_models (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  unique (shop_id, id)
);
create unique index if not exists fabric_models_shop_name_lower
  on public.fabric_models (shop_id, lower(name));

create table if not exists public.fabric_shades (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  model_id uuid not null,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  unique (shop_id, id),
  foreign key (shop_id, model_id) references public.fabric_models(shop_id, id) on delete restrict
);
create unique index if not exists fabric_shades_model_name_lower
  on public.fabric_shades (shop_id, model_id, lower(name));

create table if not exists public.fabric_rolls (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  shade_id uuid not null,
  roll_number text not null check (length(trim(roll_number)) > 0),
  initial_meters numeric(12,2) not null check (initial_meters > 0),
  remaining_meters numeric(12,2) not null check (remaining_meters >= 0 and remaining_meters <= initial_meters),
  created_at timestamptz not null default now(),
  unique (shop_id, id),
  foreign key (shop_id, shade_id) references public.fabric_shades(shop_id, id) on delete restrict
);
create unique index if not exists fabric_rolls_shop_number_lower
  on public.fabric_rolls (shop_id, lower(roll_number));
create index if not exists fabric_rolls_shop_shade on public.fabric_rolls(shop_id, shade_id);

create table if not exists public.fabric_withdrawals (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  roll_id uuid not null,
  meters numeric(12,2) not null check (meters > 0),
  staff_user_id uuid not null references auth.users(id),
  staff_name text not null check (length(trim(staff_name)) > 0),
  customer_name text not null default '',
  withdrawal_date date not null default (timezone('Asia/Amman', now())::date),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, id),
  foreign key (shop_id, roll_id) references public.fabric_rolls(shop_id, id) on delete restrict
);
create index if not exists fabric_withdrawals_shop_date on public.fabric_withdrawals(shop_id, withdrawal_date desc);
create index if not exists fabric_withdrawals_roll on public.fabric_withdrawals(shop_id, roll_id);

create table if not exists public.activity_logs (
  id bigint generated always as identity primary key,
  shop_id uuid not null references public.shops(id) on delete cascade,
  actor_user_id uuid references auth.users(id),
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_logs_shop_created on public.activity_logs(shop_id, created_at desc);

-- Helpers are SECURITY DEFINER to keep membership checks safe under RLS.
create or replace function public.is_shop_member(p_shop_id uuid)
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.shop_members m
    where m.shop_id = p_shop_id and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_shop_owner(p_shop_id uuid)
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.shop_members m
    where m.shop_id = p_shop_id and m.user_id = auth.uid() and m.role = 'owner'
  );
$$;

create or replace function public.can_manage_inventory(p_shop_id uuid)
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.shop_members m
    join public.shops s on s.id = m.shop_id
    where m.shop_id = p_shop_id and m.user_id = auth.uid()
      and (m.role = 'owner' or s.staff_can_manage_inventory)
  );
$$;

alter table public.shops enable row level security;
alter table public.shop_members enable row level security;
alter table public.fabric_models enable row level security;
alter table public.fabric_shades enable row level security;
alter table public.fabric_rolls enable row level security;
alter table public.fabric_withdrawals enable row level security;
alter table public.activity_logs enable row level security;

create policy "members read own shop" on public.shops
  for select to authenticated using (public.is_shop_member(id));
create policy "owners update own shop" on public.shops
  for update to authenticated using (public.is_shop_owner(id)) with check (public.is_shop_owner(id));

create policy "members read memberships" on public.shop_members
  for select to authenticated using (public.is_shop_member(shop_id));
create policy "owners manage memberships" on public.shop_members
  for all to authenticated using (public.is_shop_owner(shop_id)) with check (public.is_shop_owner(shop_id));

create policy "members read models" on public.fabric_models
  for select to authenticated using (public.is_shop_member(shop_id));
create policy "authorized manage models" on public.fabric_models
  for all to authenticated using (public.can_manage_inventory(shop_id)) with check (public.can_manage_inventory(shop_id));

create policy "members read shades" on public.fabric_shades
  for select to authenticated using (public.is_shop_member(shop_id));
create policy "authorized manage shades" on public.fabric_shades
  for all to authenticated using (public.can_manage_inventory(shop_id)) with check (public.can_manage_inventory(shop_id));

create policy "members read rolls" on public.fabric_rolls
  for select to authenticated using (public.is_shop_member(shop_id));
create policy "authorized manage rolls" on public.fabric_rolls
  for all to authenticated using (public.can_manage_inventory(shop_id)) with check (public.can_manage_inventory(shop_id));

create policy "members read withdrawals" on public.fabric_withdrawals
  for select to authenticated using (public.is_shop_member(shop_id));
-- Withdrawal writes are intentionally restricted to the RPC below.
create policy "members read activity" on public.activity_logs
  for select to authenticated using (public.is_shop_member(shop_id));

-- Atomic withdrawal: row lock prevents two staff members from overspending the same roll.
create or replace function public.record_fabric_withdrawal(
  p_shop_id uuid,
  p_roll_id uuid,
  p_meters numeric,
  p_staff_name text,
  p_customer_name text default ''
)
returns public.fabric_withdrawals
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_roll public.fabric_rolls;
  v_result public.fabric_withdrawals;
  v_today date := timezone('Asia/Amman', now())::date;
begin
  if auth.uid() is null or not public.is_shop_member(p_shop_id) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_meters is null or p_meters <= 0 or p_meters <> round(p_meters, 2) or length(trim(coalesce(p_staff_name,''))) = 0 then
    raise exception 'invalid_withdrawal' using errcode = '22023';
  end if;

  select * into v_roll
  from public.fabric_rolls
  where id = p_roll_id and shop_id = p_shop_id
  for update;

  if not found then raise exception 'roll_not_found' using errcode = 'P0002'; end if;
  if v_roll.remaining_meters < p_meters then
    raise exception 'insufficient_stock' using errcode = '22003';
  end if;

  update public.fabric_rolls
  set remaining_meters = remaining_meters - p_meters
  where id = p_roll_id and shop_id = p_shop_id;

  insert into public.fabric_withdrawals
    (shop_id, roll_id, meters, staff_user_id, staff_name, customer_name, withdrawal_date)
  values
    (p_shop_id, p_roll_id, p_meters, auth.uid(), trim(p_staff_name), coalesce(trim(p_customer_name),''), v_today)
  returning * into v_result;

  insert into public.activity_logs(shop_id, actor_user_id, action, details)
  values (p_shop_id, auth.uid(), 'withdrawal.created',
    jsonb_build_object('withdrawal_id',v_result.id,'roll_number',v_roll.roll_number,'meters',p_meters));

  return v_result;
end;
$$;

-- Only today's withdrawals can be changed or removed; stock is adjusted under a row lock.
create or replace function public.edit_today_fabric_withdrawal(
  p_shop_id uuid,
  p_withdrawal_id uuid,
  p_new_roll_id uuid,
  p_new_meters numeric,
  p_staff_name text,
  p_customer_name text default ''
)
returns public.fabric_withdrawals
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_old public.fabric_withdrawals;
  v_old_roll public.fabric_rolls;
  v_new_roll public.fabric_rolls;
  v_result public.fabric_withdrawals;
  v_today date := timezone('Asia/Amman', now())::date;
begin
  if auth.uid() is null or not public.is_shop_member(p_shop_id) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_new_meters is null or p_new_meters <= 0 or p_new_meters <> round(p_new_meters, 2) or length(trim(coalesce(p_staff_name,''))) = 0 then
    raise exception 'invalid_withdrawal' using errcode = '22023';
  end if;

  select * into v_old from public.fabric_withdrawals
  where id=p_withdrawal_id and shop_id=p_shop_id for update;
  if not found then raise exception 'withdrawal_not_found' using errcode = 'P0002'; end if;
  if v_old.withdrawal_date <> v_today then
    raise exception 'historical_withdrawal_locked' using errcode = '42501';
  end if;

  -- Lock both rolls in deterministic ID order to avoid deadlocks.
  perform 1 from public.fabric_rolls
  where shop_id=p_shop_id and id in (v_old.roll_id,p_new_roll_id)
  order by id for update;

  select * into v_old_roll from public.fabric_rolls where id=v_old.roll_id and shop_id=p_shop_id;
  select * into v_new_roll from public.fabric_rolls where id=p_new_roll_id and shop_id=p_shop_id;
  if v_old_roll.id is null or v_new_roll.id is null then raise exception 'roll_not_found' using errcode = 'P0002'; end if;

  if v_old.roll_id = p_new_roll_id then
    if v_old_roll.remaining_meters + v_old.meters < p_new_meters then
      raise exception 'insufficient_stock' using errcode = '22003';
    end if;
    update public.fabric_rolls set remaining_meters=remaining_meters + v_old.meters - p_new_meters
      where id=v_old.roll_id and shop_id=p_shop_id;
  else
    if v_new_roll.remaining_meters < p_new_meters then raise exception 'insufficient_stock' using errcode = '22003'; end if;
    update public.fabric_rolls set remaining_meters=remaining_meters + v_old.meters
      where id=v_old.roll_id and shop_id=p_shop_id;
    update public.fabric_rolls set remaining_meters=remaining_meters - p_new_meters
      where id=p_new_roll_id and shop_id=p_shop_id;
  end if;

  update public.fabric_withdrawals
  set roll_id=p_new_roll_id, meters=p_new_meters, staff_name=trim(p_staff_name),
      customer_name=coalesce(trim(p_customer_name),''), updated_at=now()
  where id=p_withdrawal_id and shop_id=p_shop_id
  returning * into v_result;

  insert into public.activity_logs(shop_id, actor_user_id, action, details)
  values (p_shop_id, auth.uid(), 'withdrawal.updated',
    jsonb_build_object('withdrawal_id',v_result.id,'old_roll_id',v_old.roll_id,'new_roll_id',p_new_roll_id,'meters',p_new_meters));
  return v_result;
end;
$$;

create or replace function public.delete_today_fabric_withdrawal(
  p_shop_id uuid,
  p_withdrawal_id uuid
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_old public.fabric_withdrawals;
begin
  if auth.uid() is null or not public.is_shop_member(p_shop_id) then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  select * into v_old from public.fabric_withdrawals
  where id=p_withdrawal_id and shop_id=p_shop_id for update;
  if not found then raise exception 'withdrawal_not_found' using errcode = 'P0002'; end if;
  if v_old.withdrawal_date <> timezone('Asia/Amman', now())::date then
    raise exception 'historical_withdrawal_locked' using errcode = '42501';
  end if;

  update public.fabric_rolls set remaining_meters=remaining_meters+v_old.meters
  where id=v_old.roll_id and shop_id=v_old.shop_id;
  delete from public.fabric_withdrawals where id=v_old.id and shop_id=v_old.shop_id;

  insert into public.activity_logs(shop_id, actor_user_id, action, details)
  values (v_old.shop_id, auth.uid(), 'withdrawal.deleted',
    jsonb_build_object('withdrawal_id',v_old.id,'roll_id',v_old.roll_id,'meters',v_old.meters));
end;
$$;

revoke all on function public.record_fabric_withdrawal(uuid,uuid,numeric,text,text) from public;
revoke all on function public.edit_today_fabric_withdrawal(uuid,uuid,uuid,numeric,text,text) from public;
revoke all on function public.delete_today_fabric_withdrawal(uuid,uuid) from public;
grant execute on function public.record_fabric_withdrawal(uuid,uuid,numeric,text,text) to authenticated;
grant execute on function public.edit_today_fabric_withdrawal(uuid,uuid,uuid,numeric,text,text) to authenticated;
grant execute on function public.delete_today_fabric_withdrawal(uuid,uuid) to authenticated;


-- First-time shop setup: the signed-in creator becomes the shop owner.
create or replace function public.create_moov_shop(p_name text)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_shop_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if length(trim(coalesce(p_name,''))) = 0 then
    raise exception 'shop_name_required' using errcode = '22023';
  end if;
  insert into public.shops(name) values (trim(p_name)) returning id into v_shop_id;
  insert into public.shop_members(shop_id,user_id,role) values (v_shop_id,auth.uid(),'owner');
  insert into public.activity_logs(shop_id,actor_user_id,action,details)
    values(v_shop_id,auth.uid(),'shop.created',jsonb_build_object('name',trim(p_name)));
  return v_shop_id;
end;
$$;
revoke all on function public.create_moov_shop(text) from public;
grant execute on function public.create_moov_shop(text) to authenticated;


-- The browser must never write the stock balance directly.
-- New rolls always start with remaining_meters = initial_meters.
create or replace function public.initialize_roll_balance()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.remaining_meters := new.initial_meters;
  return new;
end;
$$;
drop trigger if exists initialize_roll_balance_before_insert on public.fabric_rolls;
create trigger initialize_roll_balance_before_insert
before insert on public.fabric_rolls
for each row execute function public.initialize_roll_balance();

-- Supabase grants table privileges by default in many projects. Restrict
-- browser updates to descriptive roll fields; SECURITY DEFINER withdrawal
-- functions above can still update remaining_meters safely.
revoke update on public.fabric_rolls from authenticated;
grant update (shade_id, roll_number, initial_meters) on public.fabric_rolls to authenticated;
