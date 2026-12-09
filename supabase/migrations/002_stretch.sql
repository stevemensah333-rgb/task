-- Stretch goals: due dates, manual ordering, list sharing.
-- Run in Supabase: SQL Editor → paste → Run. Safe to run once after 001_init.sql.
-- Backward compatible: the existing app keeps working before the new frontend is deployed.

-- ── Items: due date and manual order ────────────────────────────────────────
alter table public.items add column due_date date;

-- New items go to the end by default (milliseconds since epoch); drag-and-drop
-- writes values between neighbours, so a float is used.
alter table public.items
  add column position double precision not null
  default (extract(epoch from clock_timestamp()) * 1000);
update public.items set position = extract(epoch from created_at) * 1000;
create index items_list_position_idx on public.items (list_id, position);

-- ── Sharing ─────────────────────────────────────────────────────────────────
create table public.list_shares (
  list_id    uuid not null references public.lists (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  email      text not null,
  created_at timestamptz not null default now(),
  primary key (list_id, user_id)
);
create index list_shares_user_id_idx on public.list_shares (user_id);

alter table public.list_shares enable row level security;
revoke all on public.list_shares from anon;

-- Helper functions live in a schema the API does not expose. They are
-- SECURITY DEFINER so policies on lists and list_shares can reference each
-- other without infinite recursion. They only ever answer for auth.uid().
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_list_owner(p_list_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lists where id = p_list_id and user_id = (select auth.uid()));
$$;

create or replace function private.has_list_access(p_list_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lists where id = p_list_id and user_id = (select auth.uid()))
      or exists (select 1 from public.list_shares where list_id = p_list_id and user_id = (select auth.uid()));
$$;

revoke all on function private.is_list_owner(uuid), private.has_list_access(uuid) from public, anon;
grant execute on function private.is_list_owner(uuid), private.has_list_access(uuid) to authenticated;

-- ── Lists: owner or shared user can read; only owner can change ─────────────
drop policy "lists: owner can select" on public.lists;
-- Ownership is checked directly on the row: INSERT ... RETURNING evaluates this
-- policy against the new row, which a helper querying public.lists can't see yet.
create or replace function private.is_shared_with_me(p_list_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.list_shares where list_id = p_list_id and user_id = (select auth.uid()));
$$;
revoke all on function private.is_shared_with_me(uuid) from public, anon;
grant execute on function private.is_shared_with_me(uuid) to authenticated;

create policy "lists: owner or shared user can select" on public.lists
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_shared_with_me(id));
-- insert / update / delete policies from 001 stay owner-only.

-- ── Items: anyone with access to the list ───────────────────────────────────
drop policy "items: owner can select" on public.items;
drop policy "items: owner can insert" on public.items;
drop policy "items: owner can update" on public.items;
drop policy "items: owner can delete" on public.items;

create policy "items: list members can select" on public.items
  for select to authenticated using (private.has_list_access(list_id));
create policy "items: list members can insert" on public.items
  for insert to authenticated
  with check (user_id = (select auth.uid()) and private.has_list_access(list_id));
create policy "items: list members can update" on public.items
  for update to authenticated
  using (private.has_list_access(list_id))
  with check (private.has_list_access(list_id));
create policy "items: list members can delete" on public.items
  for delete to authenticated using (private.has_list_access(list_id));

-- ── Shares: owner manages; shared user can see and leave ────────────────────
create policy "shares: owner or member can select" on public.list_shares
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_list_owner(list_id));
create policy "shares: owner can remove, member can leave" on public.list_shares
  for delete to authenticated
  using (user_id = (select auth.uid()) or private.is_list_owner(list_id));
-- No insert/update policies: shares are created only through share_list() below.

-- ── Column-level update rights ──────────────────────────────────────────────
-- Nobody can change who owns a row or move it to another list via the API.
revoke update on public.lists from authenticated;
grant update (name) on public.lists to authenticated;
revoke update on public.items from authenticated;
grant update (text, done, due_date, position) on public.items to authenticated;
revoke insert, update on public.list_shares from authenticated;

-- ── share_list(): look up a user by email and share a list with them ────────
create or replace function public.share_list(p_list_id uuid, p_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_target uuid;
  v_email  text := lower(btrim(p_email));
begin
  if (select auth.uid()) is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.lists where id = p_list_id and user_id = (select auth.uid())) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  select id into v_target from auth.users where lower(email) = v_email;
  if v_target is null then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;
  if v_target = (select auth.uid()) then
    raise exception 'cannot_share_with_self' using errcode = '22023';
  end if;
  insert into public.list_shares (list_id, user_id, email)
  values (p_list_id, v_target, v_email)
  on conflict (list_id, user_id) do nothing;
  return v_email;
end;
$$;

revoke all on function public.share_list(uuid, text) from public, anon;
grant execute on function public.share_list(uuid, text) to authenticated;
