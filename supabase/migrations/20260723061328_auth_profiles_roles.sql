-- Phase 2: authentication profiles and database-backed roles.
-- This migration intentionally does not infer an administrator. Assign the
-- first Admin manually in the Supabase SQL editor after registration.

create schema if not exists app_private;
revoke all on schema app_private from public, anon;
grant usage on schema app_private to authenticated, service_role;

drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_email_changed on auth.users;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.handle_user_email_changed() cascade;
drop function if exists public.admin_update_profile(uuid, text, boolean) cascade;
drop function if exists public.current_profile_role() cascade;
drop function if exists public.is_admin() cascade;
drop function if exists public.is_admin_or_asset_manager() cascade;
drop table if exists public.profiles cascade;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  department text,
  role text not null default 'User',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_not_blank check (btrim(full_name) <> ''),
  constraint profiles_email_not_blank check (btrim(email) <> ''),
  constraint profiles_email_lowercase check (email = lower(email)),
  constraint profiles_role_check check (
    role in ('Admin', 'Asset Manager', 'User')
  )
);

create unique index profiles_email_unique_idx on public.profiles (lower(email));
create index profiles_active_role_idx
  on public.profiles (is_active, role)
  where is_active = true;

create or replace function app_private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function app_private.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
begin
  profile_name := nullif(btrim(new.raw_user_meta_data ->> 'full_name'), '');

  insert into public.profiles (
    id,
    full_name,
    email,
    department,
    role,
    is_active
  )
  values (
    new.id,
    coalesce(profile_name, split_part(coalesce(new.email, ''), '@', 1), 'New user'),
    lower(coalesce(new.email, '')),
    nullif(btrim(new.raw_user_meta_data ->> 'department'), ''),
    'User',
    true
  );

  return new;
end;
$$;

create or replace function public.handle_user_email_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
  set email = lower(coalesce(new.email, ''))
  where id = new.id;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.handle_user_email_changed() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create trigger on_auth_user_email_changed
after update of email on auth.users
for each row
when (old.email is distinct from new.email)
execute function public.handle_user_email_changed();

-- Backfill any accounts created before the trigger was installed. All accounts
-- receive the least-privileged role; no administrator is inferred.
insert into public.profiles (
  id,
  full_name,
  email,
  department,
  role,
  is_active,
  created_at,
  updated_at
)
select
  users.id,
  coalesce(
    nullif(btrim(users.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(users.email, ''), '@', 1),
    'New user'
  ),
  lower(coalesce(users.email, '')),
  nullif(btrim(users.raw_user_meta_data ->> 'department'), ''),
  'User',
  true,
  users.created_at,
  users.updated_at
from auth.users as users
on conflict (id) do nothing;

create or replace function app_private.current_profile_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select profiles.role
  from public.profiles as profiles
  where profiles.id = (select auth.uid())
    and profiles.is_active = true;
$$;

create or replace function app_private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select app_private.current_profile_role()) = 'Admin', false);
$$;

create or replace function app_private.is_admin_or_asset_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select app_private.current_profile_role()) in ('Admin', 'Asset Manager'),
    false
  );
$$;

revoke all on function app_private.current_profile_role() from public, anon;
revoke all on function app_private.is_admin() from public, anon;
revoke all on function app_private.is_admin_or_asset_manager() from public, anon;
grant execute on function app_private.current_profile_role() to authenticated, service_role;
grant execute on function app_private.is_admin() to authenticated, service_role;
grant execute on function app_private.is_admin_or_asset_manager() to authenticated, service_role;

create or replace function public.current_profile_role()
returns text
language sql
stable
security invoker
set search_path = ''
as $$
  select app_private.current_profile_role();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select app_private.is_admin();
$$;

create or replace function public.is_admin_or_asset_manager()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select app_private.is_admin_or_asset_manager();
$$;

create or replace function public.admin_update_profile(
  profile_id uuid,
  new_role text,
  new_is_active boolean
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_profile public.profiles;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not (select app_private.is_admin()) then
    raise exception 'Administrator permission required' using errcode = '42501';
  end if;

  if new_role not in ('Admin', 'Asset Manager', 'User') then
    raise exception 'Invalid profile role' using errcode = '22023';
  end if;

  if profile_id = (select auth.uid()) and new_is_active = false then
    raise exception 'Administrators cannot deactivate their own account'
      using errcode = '22023';
  end if;

  update public.profiles
  set role = new_role,
      is_active = new_is_active
  where id = profile_id
  returning * into updated_profile;

  if updated_profile.id is null then
    raise exception 'Profile not found' using errcode = 'P0002';
  end if;

  return updated_profile;
end;
$$;

revoke all on function public.current_profile_role() from public, anon;
revoke all on function public.is_admin() from public, anon;
revoke all on function public.is_admin_or_asset_manager() from public, anon;
revoke all on function public.admin_update_profile(uuid, text, boolean)
  from public, anon;
grant execute on function public.current_profile_role() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_admin_or_asset_manager() to authenticated, service_role;
grant execute on function public.admin_update_profile(uuid, text, boolean)
  to authenticated, service_role;

alter table public.profiles enable row level security;

create policy profiles_select_authorized
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
  or (select app_private.is_admin())
  or (
    (select app_private.current_profile_role()) = 'Asset Manager'
    and is_active = true
  )
);

create policy profiles_update_own_personal_fields
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (full_name, department) on table public.profiles to authenticated;
grant all on table public.profiles to service_role;
