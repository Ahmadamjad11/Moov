-- Allow authenticated shop members to add audit entries for inventory changes.
create policy "members add activity" on public.activity_logs
  for insert to authenticated
  with check (public.is_shop_member(shop_id) and actor_user_id = auth.uid());
