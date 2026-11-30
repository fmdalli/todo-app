-- To-Do-App: initial schema
-- Run this once in the Supabase SQL editor (or with `supabase db push`).
--
-- Design:
-- * Every row belongs to a user (owner_id). Row Level Security makes sure
--   people only ever see their own data.
-- * Lists can later be shared: list_members gives other users access to a
--   list and all of its tasks. The app does not offer sharing yet, but the
--   rules are already in place, so it can be added without a migration of
--   existing data.
-- * Deletes are soft (deleted_at) so they sync between devices.
-- * updated_at is written by the app (used for "last write wins"),
--   server_updated_at is written by the database and used as the sync cursor.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ tables

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp()
);

create table public.list_members (
  list_id uuid not null references public.lists (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'editor' check (role in ('editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (list_id, user_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  list_id uuid references public.lists (id) on delete set null,
  title text not null check (char_length(title) between 1 and 1000),
  notes text not null default '',
  due_date date,
  due_time time,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly')),
  completed_at timestamptz,
  -- Checklist items: [{ "id": "...", "title": "...", "done": false }]
  subtasks jsonb not null default '[]'::jsonb check (jsonb_typeof(subtasks) = 'array'),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  server_updated_at timestamptz not null default clock_timestamp()
);

create index lists_owner_sync_idx on public.lists (owner_id, server_updated_at);
create index tasks_owner_sync_idx on public.tasks (owner_id, server_updated_at);
create index tasks_list_idx on public.tasks (list_id);
create index list_members_user_idx on public.list_members (user_id);

-- ------------------------------------------------------------------ sync cursor

create or replace function public.touch_server_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger lists_touch before insert or update on public.lists
  for each row execute function public.touch_server_updated_at();
create trigger tasks_touch before insert or update on public.tasks
  for each row execute function public.touch_server_updated_at();

-- The owner of a row can never be changed.
create or replace function public.keep_owner()
returns trigger
language plpgsql
as $$
begin
  new.owner_id := old.owner_id;
  return new;
end;
$$;

create trigger lists_keep_owner before update on public.lists
  for each row execute function public.keep_owner();
create trigger tasks_keep_owner before update on public.tasks
  for each row execute function public.keep_owner();

-- ------------------------------------------------------------------ access helpers
-- security definer avoids recursive policy checks between lists and list_members.

create or replace function public.can_read_list(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.lists l where l.id = target and l.owner_id = (select auth.uid()))
      or exists (select 1 from public.list_members m where m.list_id = target and m.user_id = (select auth.uid()));
$$;

create or replace function public.can_edit_list(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.lists l where l.id = target and l.owner_id = (select auth.uid()))
      or exists (
        select 1 from public.list_members m
        where m.list_id = target and m.user_id = (select auth.uid()) and m.role = 'editor'
      );
$$;

revoke all on function public.can_read_list(uuid) from public;
revoke all on function public.can_edit_list(uuid) from public;
grant execute on function public.can_read_list(uuid) to authenticated;
grant execute on function public.can_edit_list(uuid) to authenticated;

-- ------------------------------------------------------------------ row level security

alter table public.lists enable row level security;
alter table public.list_members enable row level security;
alter table public.tasks enable row level security;

-- lists
create policy "lists: read own or shared" on public.lists
  for select to authenticated
  using (owner_id = (select auth.uid()) or public.can_read_list(id));

create policy "lists: create own" on public.lists
  for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "lists: edit own or shared as editor" on public.lists
  for update to authenticated
  using (public.can_edit_list(id))
  with check (public.can_edit_list(id));

create policy "lists: delete own" on public.lists
  for delete to authenticated
  using (owner_id = (select auth.uid()));

-- list_members: the list owner manages members, members see their own membership.
create policy "members: read" on public.list_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.lists l where l.id = list_id and l.owner_id = (select auth.uid()))
  );

create policy "members: owner adds" on public.list_members
  for insert to authenticated
  with check (exists (select 1 from public.lists l where l.id = list_id and l.owner_id = (select auth.uid())));

create policy "members: owner changes" on public.list_members
  for update to authenticated
  using (exists (select 1 from public.lists l where l.id = list_id and l.owner_id = (select auth.uid())));

create policy "members: owner removes or member leaves" on public.list_members
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (select 1 from public.lists l where l.id = list_id and l.owner_id = (select auth.uid()))
  );

-- tasks
create policy "tasks: read own or in shared list" on public.tasks
  for select to authenticated
  using (owner_id = (select auth.uid()) or (list_id is not null and public.can_read_list(list_id)));

create policy "tasks: create own" on public.tasks
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and (list_id is null or public.can_edit_list(list_id))
  );

create policy "tasks: edit own or in shared list as editor" on public.tasks
  for update to authenticated
  using (owner_id = (select auth.uid()) or (list_id is not null and public.can_edit_list(list_id)))
  with check (owner_id = (select auth.uid()) or (list_id is not null and public.can_edit_list(list_id)));

create policy "tasks: delete own" on public.tasks
  for delete to authenticated
  using (owner_id = (select auth.uid()));
