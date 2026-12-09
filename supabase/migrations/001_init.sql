-- Lists and items, private to each user.
-- Run in Supabase: SQL Editor → paste → Run.

create table public.lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.items (
  id         uuid primary key default gen_random_uuid(),
  list_id    uuid not null references public.lists (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text       text not null check (char_length(btrim(text)) between 1 and 500),
  done       boolean not null default false,
  created_at timestamptz not null default now()
);

create index lists_user_id_idx on public.lists (user_id);
create index items_list_id_idx on public.items (list_id);
create index items_user_id_idx on public.items (user_id);

-- Row-level security: every row is visible and editable only by its owner.
alter table public.lists enable row level security;
alter table public.items enable row level security;

-- Signed-out visitors get nothing.
revoke all on public.lists from anon;
revoke all on public.items from anon;

create policy "lists: owner can select" on public.lists
  for select to authenticated using (user_id = (select auth.uid()));
create policy "lists: owner can insert" on public.lists
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "lists: owner can update" on public.lists
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "lists: owner can delete" on public.lists
  for delete to authenticated using (user_id = (select auth.uid()));

-- Items: the row must be the user's AND its list must be the user's,
-- so nobody can attach an item to someone else's list.
create policy "items: owner can select" on public.items
  for select to authenticated using (user_id = (select auth.uid()));
create policy "items: owner can insert" on public.items
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lists l where l.id = list_id and l.user_id = (select auth.uid()))
  );
create policy "items: owner can update" on public.items
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lists l where l.id = list_id and l.user_id = (select auth.uid()))
  );
create policy "items: owner can delete" on public.items
  for delete to authenticated using (user_id = (select auth.uid()));
