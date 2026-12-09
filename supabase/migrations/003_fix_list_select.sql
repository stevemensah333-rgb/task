-- Fix for 002: creating a list failed with "new row violates row-level security policy".
-- INSERT ... RETURNING checks the SELECT policy against the new row, and the
-- has_list_access() helper queries public.lists, which can't yet see that row.
-- Check ownership directly on the row; use a helper only for the sharing lookup.
-- Safe to run more than once.

create or replace function private.is_shared_with_me(p_list_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.list_shares where list_id = p_list_id and user_id = (select auth.uid()));
$$;
revoke all on function private.is_shared_with_me(uuid) from public, anon;
grant execute on function private.is_shared_with_me(uuid) to authenticated;

drop policy if exists "lists: owner or shared user can select" on public.lists;
drop policy if exists "lists: owner can select" on public.lists;
create policy "lists: owner or shared user can select" on public.lists
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_shared_with_me(id));
