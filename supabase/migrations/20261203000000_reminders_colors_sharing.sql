-- To-Do-App: reminders, list colours/icons, flexible repeats and list sharing.
-- Run this once in the Supabase SQL editor after 20261130000000_init.sql.

-- ------------------------------------------------------------------ tasks

-- Repeat rules are now more flexible ("every:2:week", "after:3:day",
-- "days:1,4", "monthday:15", see src/lib/repeat.ts). The old values stay valid.
alter table public.tasks drop constraint if exists tasks_repeat_check;
alter table public.tasks add constraint tasks_repeat_check check (
  repeat ~ '^(none|daily|weekdays|weekly|monthly|yearly|(every|after):[0-9]{1,3}:(day|week|month|year)|days:[0-6](,[0-6]){0,6}|monthday:(-1|[1-9]|[12][0-9]|3[01]))$'
);

-- Reminder in minutes before the due time, null = no reminder.
alter table public.tasks add column if not exists reminder_minutes integer
  check (reminder_minutes is null or reminder_minutes between 0 and 525600);

-- ------------------------------------------------------------------ lists

alter table public.lists add column if not exists color text not null default 'blue'
  check (char_length(color) between 1 and 30);
alter table public.lists add column if not exists icon text not null default 'folder-outline'
  check (char_length(icon) between 1 and 60);

-- ------------------------------------------------------------------ sharing
-- The owner of a list invites another registered user by e-mail address.
-- security definer is needed to look the address up in auth.users; the
-- function checks itself that the caller owns the list.

create or replace function public.share_list(p_list uuid, p_email text, p_role text default 'editor')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  if p_role not in ('editor', 'viewer') then
    raise exception 'invalid_role';
  end if;
  if not exists (select 1 from public.lists l where l.id = p_list and l.owner_id = (select auth.uid())) then
    raise exception 'not_owner';
  end if;
  select u.id into target from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1;
  if target is null then
    raise exception 'user_not_found';
  end if;
  if target = (select auth.uid()) then
    raise exception 'is_self';
  end if;

  insert into public.list_members (list_id, user_id, role)
  values (p_list, target, p_role)
  on conflict (list_id, user_id) do update set role = excluded.role;

  -- Touch the list and its tasks so the new member's next sync picks them up.
  update public.lists set server_updated_at = clock_timestamp() where id = p_list;
  update public.tasks set server_updated_at = clock_timestamp() where list_id = p_list;
  return target;
end;
$$;

-- Everyone who can see a list sees who else is in it.
create or replace function public.list_people(p_list uuid)
returns table (user_id uuid, email text, role text, is_owner boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select l.owner_id, u.email::text, 'owner', true
    from public.lists l join auth.users u on u.id = l.owner_id
   where l.id = p_list and public.can_read_list(p_list)
  union all
  select m.user_id, u.email::text, m.role, false
    from public.list_members m join auth.users u on u.id = m.user_id
   where m.list_id = p_list and public.can_read_list(p_list);
$$;

revoke all on function public.share_list(uuid, text, text) from public;
revoke all on function public.list_people(uuid) from public;
grant execute on function public.share_list(uuid, text, text) to authenticated;
grant execute on function public.list_people(uuid) to authenticated;
