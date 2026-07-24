-- Phase 3: authoritative asset inventory and immutable audit history.
-- The brief defines this as a startover. Only the legacy application asset
-- table is replaced; auth and Supabase-managed schemas are left intact.

drop function if exists public.search_assets(
  text, text, text, text, text, text, text, text, integer, integer
) cascade;
drop function if exists public.create_asset(
  text, text, text, text, text, text, text, text, text, date, numeric,
  text, text, date, integer, numeric, text
) cascade;
drop function if exists public.update_asset(
  uuid, text, text, text, text, text, text, text, text, date, numeric,
  text, text, date, integer, numeric, text
) cascade;
drop function if exists public.archive_asset(uuid, text) cascade;
drop function if exists public.restore_asset(uuid) cascade;
drop table if exists public.asset_audit_logs cascade;
drop table if exists public.assets cascade;
drop function if exists public.set_updated_at() cascade;
drop function if exists public.prevent_created_by_change() cascade;

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  asset_code text not null,
  asset_name text not null,
  description text,
  asset_type text not null,
  category text not null,
  brand text,
  model text,
  serial_number text,
  status text not null default 'Available',
  condition text not null default 'Good',
  purchase_date date,
  purchase_price numeric(12,2),
  location text,
  notes text,
  depreciation_method text not null default 'Straight Line',
  depreciation_start_date date,
  useful_life_months integer,
  salvage_value numeric(12,2) not null default 0,
  created_by uuid not null references auth.users(id),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  is_archived boolean not null default false,
  archived_at timestamptz,
  archived_by uuid references auth.users(id),
  disposed_at timestamptz,
  constraint assets_code_not_blank check (btrim(asset_code) <> ''),
  constraint assets_name_not_blank check (btrim(asset_name) <> ''),
  constraint assets_type_not_blank check (btrim(asset_type) <> ''),
  constraint assets_category_not_blank check (btrim(category) <> ''),
  constraint assets_status_check check (
    status in (
      'Available',
      'Assigned',
      'Return Requested',
      'Under Maintenance',
      'Retired',
      'Disposed'
    )
  ),
  constraint assets_condition_check check (
    condition in ('New', 'Good', 'Fair', 'Damaged', 'For Repair', 'Unserviceable')
  ),
  constraint assets_depreciation_method_check check (
    depreciation_method = 'Straight Line'
  ),
  constraint assets_purchase_price_nonnegative check (
    purchase_price is null or purchase_price >= 0
  ),
  constraint assets_salvage_value_nonnegative check (salvage_value >= 0),
  constraint assets_salvage_not_above_purchase check (
    (purchase_price is null and salvage_value = 0)
    or (purchase_price is not null and salvage_value <= purchase_price)
  ),
  constraint assets_useful_life_positive check (
    useful_life_months is null or useful_life_months > 0
  ),
  constraint assets_archive_metadata_consistent check (
    (is_archived = false and archived_at is null and archived_by is null)
    or (is_archived = true and archived_at is not null and archived_by is not null)
  ),
  constraint assets_disposal_metadata_consistent check (
    (status = 'Disposed' and disposed_at is not null)
    or (status <> 'Disposed' and disposed_at is null)
  )
);

create unique index assets_code_unique_idx
  on public.assets (lower(asset_code));
create unique index assets_serial_number_unique_idx
  on public.assets (lower(serial_number))
  where serial_number is not null and btrim(serial_number) <> '';
create index assets_status_active_idx
  on public.assets (status)
  where is_archived = false;
create index assets_category_idx on public.assets (category);
create index assets_type_idx on public.assets (asset_type);
create index assets_created_at_idx on public.assets (created_at desc);
create index assets_created_by_idx on public.assets (created_by);
create index assets_updated_by_idx on public.assets (updated_by)
  where updated_by is not null;
create index assets_archived_by_idx on public.assets (archived_by)
  where archived_by is not null;

create trigger assets_set_updated_at
before update on public.assets
for each row execute function app_private.set_updated_at();

create table public.asset_audit_logs (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.assets(id),
  actor_id uuid references public.profiles(id),
  event_type text not null,
  description text not null,
  old_values jsonb,
  new_values jsonb,
  metadata jsonb,
  created_at timestamptz not null default now(),
  constraint asset_audit_event_not_blank check (btrim(event_type) <> ''),
  constraint asset_audit_description_not_blank check (btrim(description) <> '')
);

create index asset_audit_logs_asset_created_idx
  on public.asset_audit_logs (asset_id, created_at desc);
create index asset_audit_logs_actor_idx
  on public.asset_audit_logs (actor_id)
  where actor_id is not null;

create or replace function app_private.write_asset_audit_log(
  asset_id uuid,
  event_type text,
  description text,
  old_values jsonb default null,
  new_values jsonb default null,
  metadata jsonb default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  audit_id uuid;
begin
  insert into public.asset_audit_logs (
    asset_id,
    actor_id,
    event_type,
    description,
    old_values,
    new_values,
    metadata
  )
  values (
    asset_id,
    (select auth.uid()),
    event_type,
    description,
    old_values,
    new_values,
    metadata
  )
  returning id into audit_id;

  return audit_id;
end;
$$;

revoke all on function app_private.write_asset_audit_log(
  uuid, text, text, jsonb, jsonb, jsonb
) from public, anon, authenticated;
grant execute on function app_private.write_asset_audit_log(
  uuid, text, text, jsonb, jsonb, jsonb
) to service_role;

create or replace function public.create_asset(
  p_asset_code text,
  p_asset_name text,
  p_description text,
  p_asset_type text,
  p_category text,
  p_brand text,
  p_model text,
  p_serial_number text,
  p_condition text,
  p_purchase_date date,
  p_purchase_price numeric,
  p_location text,
  p_notes text,
  p_depreciation_start_date date,
  p_useful_life_months integer,
  p_salvage_value numeric,
  p_depreciation_method text
)
returns public.assets
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  created_asset public.assets;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  if nullif(btrim(p_asset_code), '') is null
    or nullif(btrim(p_asset_name), '') is null
    or nullif(btrim(p_asset_type), '') is null
    or nullif(btrim(p_category), '') is null then
    raise exception 'Required asset fields cannot be blank' using errcode = '22023';
  end if;

  insert into public.assets (
    asset_code,
    asset_name,
    description,
    asset_type,
    category,
    brand,
    model,
    serial_number,
    status,
    condition,
    purchase_date,
    purchase_price,
    location,
    notes,
    depreciation_method,
    depreciation_start_date,
    useful_life_months,
    salvage_value,
    created_by,
    updated_by
  )
  values (
    btrim(p_asset_code),
    btrim(p_asset_name),
    nullif(btrim(p_description), ''),
    btrim(p_asset_type),
    btrim(p_category),
    nullif(btrim(p_brand), ''),
    nullif(btrim(p_model), ''),
    nullif(btrim(p_serial_number), ''),
    'Available',
    p_condition,
    p_purchase_date,
    p_purchase_price,
    nullif(btrim(p_location), ''),
    nullif(btrim(p_notes), ''),
    p_depreciation_method,
    p_depreciation_start_date,
    p_useful_life_months,
    coalesce(p_salvage_value, 0),
    actor_id,
    actor_id
  )
  returning * into created_asset;

  perform app_private.write_asset_audit_log(
    created_asset.id,
    'Asset Created',
    format('Asset %s was created', created_asset.asset_code),
    null,
    to_jsonb(created_asset),
    null
  );

  return created_asset;
end;
$$;

create or replace function public.update_asset(
  p_asset_id uuid,
  p_asset_code text,
  p_asset_name text,
  p_description text,
  p_asset_type text,
  p_category text,
  p_brand text,
  p_model text,
  p_serial_number text,
  p_condition text,
  p_purchase_date date,
  p_purchase_price numeric,
  p_location text,
  p_notes text,
  p_depreciation_start_date date,
  p_useful_life_months integer,
  p_salvage_value numeric,
  p_depreciation_method text
)
returns public.assets
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  old_asset public.assets;
  updated_asset public.assets;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;

  select * into old_asset
  from public.assets
  where id = p_asset_id
  for update;

  if old_asset.id is null then
    raise exception 'Asset not found' using errcode = 'P0002';
  end if;
  if old_asset.status = 'Disposed' then
    raise exception 'Disposed assets cannot be edited' using errcode = '22023';
  end if;
  if nullif(btrim(p_asset_code), '') is null
    or nullif(btrim(p_asset_name), '') is null
    or nullif(btrim(p_asset_type), '') is null
    or nullif(btrim(p_category), '') is null then
    raise exception 'Required asset fields cannot be blank' using errcode = '22023';
  end if;

  update public.assets
  set asset_code = btrim(p_asset_code),
      asset_name = btrim(p_asset_name),
      description = nullif(btrim(p_description), ''),
      asset_type = btrim(p_asset_type),
      category = btrim(p_category),
      brand = nullif(btrim(p_brand), ''),
      model = nullif(btrim(p_model), ''),
      serial_number = nullif(btrim(p_serial_number), ''),
      condition = p_condition,
      purchase_date = p_purchase_date,
      purchase_price = p_purchase_price,
      location = nullif(btrim(p_location), ''),
      notes = nullif(btrim(p_notes), ''),
      depreciation_method = p_depreciation_method,
      depreciation_start_date = p_depreciation_start_date,
      useful_life_months = p_useful_life_months,
      salvage_value = coalesce(p_salvage_value, 0),
      updated_by = actor_id
  where id = p_asset_id
  returning * into updated_asset;

  perform app_private.write_asset_audit_log(
    updated_asset.id,
    'Asset Updated',
    format('Asset %s was updated', updated_asset.asset_code),
    to_jsonb(old_asset) - array['updated_at'],
    to_jsonb(updated_asset) - array['updated_at'],
    null
  );

  return updated_asset;
end;
$$;

create or replace function public.archive_asset(
  p_asset_id uuid,
  p_reason text
)
returns public.assets
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  old_asset public.assets;
  archived_asset public.assets;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  if nullif(btrim(p_reason), '') is null then
    raise exception 'An archive reason is required' using errcode = '22023';
  end if;

  select * into old_asset
  from public.assets
  where id = p_asset_id
  for update;

  if old_asset.id is null then
    raise exception 'Asset not found' using errcode = 'P0002';
  end if;
  if old_asset.is_archived then
    raise exception 'Asset is already archived' using errcode = '22023';
  end if;
  if old_asset.status not in ('Available', 'Retired') then
    raise exception 'Only Available or Retired assets can be archived'
      using errcode = '22023';
  end if;

  update public.assets
  set is_archived = true,
      archived_at = now(),
      archived_by = actor_id,
      updated_by = actor_id
  where id = p_asset_id
  returning * into archived_asset;

  perform app_private.write_asset_audit_log(
    archived_asset.id,
    'Asset Archived',
    format('Asset %s was archived', archived_asset.asset_code),
    jsonb_build_object('is_archived', false),
    jsonb_build_object('is_archived', true),
    jsonb_build_object('reason', btrim(p_reason))
  );

  return archived_asset;
end;
$$;

create or replace function public.restore_asset(p_asset_id uuid)
returns public.assets
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  restored_asset public.assets;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin()) then
    raise exception 'Administrator permission required' using errcode = '42501';
  end if;

  update public.assets
  set is_archived = false,
      archived_at = null,
      archived_by = null,
      updated_by = actor_id
  where id = p_asset_id
    and is_archived = true
    and status <> 'Disposed'
  returning * into restored_asset;

  if restored_asset.id is null then
    raise exception 'Archived asset not found or cannot be restored'
      using errcode = 'P0002';
  end if;

  perform app_private.write_asset_audit_log(
    restored_asset.id,
    'Asset Restored',
    format('Asset %s was restored', restored_asset.asset_code),
    jsonb_build_object('is_archived', true),
    jsonb_build_object('is_archived', false),
    null
  );

  return restored_asset;
end;
$$;

create or replace function public.search_assets(
  p_search text default null,
  p_status text default null,
  p_asset_type text default null,
  p_category text default null,
  p_condition text default null,
  p_location text default null,
  p_sort text default 'created_at',
  p_direction text default 'desc',
  p_page integer default 1,
  p_page_size integer default 20,
  p_include_archived boolean default false
)
returns table (
  id uuid,
  asset_code text,
  asset_name text,
  description text,
  asset_type text,
  category text,
  brand text,
  model text,
  serial_number text,
  status text,
  condition text,
  purchase_date date,
  purchase_price numeric,
  location text,
  depreciation_start_date date,
  useful_life_months integer,
  salvage_value numeric,
  is_archived boolean,
  created_at timestamptz,
  updated_at timestamptz,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    assets.id,
    assets.asset_code,
    assets.asset_name,
    assets.description,
    assets.asset_type,
    assets.category,
    assets.brand,
    assets.model,
    assets.serial_number,
    assets.status,
    assets.condition,
    assets.purchase_date,
    assets.purchase_price,
    assets.location,
    assets.depreciation_start_date,
    assets.useful_life_months,
    assets.salvage_value,
    assets.is_archived,
    assets.created_at,
    assets.updated_at,
    count(*) over() as total_count
  from public.assets as assets
  where (p_include_archived or assets.is_archived = false)
    and (
      nullif(btrim(p_search), '') is null
      or assets.asset_code ilike '%' || btrim(p_search) || '%'
      or assets.asset_name ilike '%' || btrim(p_search) || '%'
      or coalesce(assets.serial_number, '') ilike '%' || btrim(p_search) || '%'
      or coalesce(assets.brand, '') ilike '%' || btrim(p_search) || '%'
      or coalesce(assets.model, '') ilike '%' || btrim(p_search) || '%'
    )
    and (nullif(p_status, '') is null or assets.status = p_status)
    and (nullif(p_asset_type, '') is null or assets.asset_type = p_asset_type)
    and (nullif(p_category, '') is null or assets.category = p_category)
    and (nullif(p_condition, '') is null or assets.condition = p_condition)
    and (
      nullif(btrim(p_location), '') is null
      or coalesce(assets.location, '') ilike '%' || btrim(p_location) || '%'
    )
  order by
    case when p_sort = 'asset_code' and p_direction = 'asc' then assets.asset_code end asc,
    case when p_sort = 'asset_code' and p_direction = 'desc' then assets.asset_code end desc,
    case when p_sort = 'asset_name' and p_direction = 'asc' then assets.asset_name end asc,
    case when p_sort = 'asset_name' and p_direction = 'desc' then assets.asset_name end desc,
    case when p_sort = 'status' and p_direction = 'asc' then assets.status end asc,
    case when p_sort = 'status' and p_direction = 'desc' then assets.status end desc,
    case when p_sort = 'purchase_date' and p_direction = 'asc' then assets.purchase_date end asc nulls last,
    case when p_sort = 'purchase_date' and p_direction = 'desc' then assets.purchase_date end desc nulls last,
    case when p_sort = 'created_at' and p_direction = 'asc' then assets.created_at end asc,
    case when p_sort = 'created_at' and p_direction = 'desc' then assets.created_at end desc,
    assets.created_at desc
  limit greatest(1, least(coalesce(p_page_size, 20), 100))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 20), 100));
$$;

revoke all on function public.create_asset(
  text, text, text, text, text, text, text, text, text, date, numeric,
  text, text, date, integer, numeric, text
) from public, anon;
revoke all on function public.update_asset(
  uuid, text, text, text, text, text, text, text, text, text, date, numeric,
  text, text, date, integer, numeric, text
) from public, anon;
revoke all on function public.archive_asset(uuid, text) from public, anon;
revoke all on function public.restore_asset(uuid) from public, anon;
revoke all on function public.search_assets(
  text, text, text, text, text, text, text, text, integer, integer, boolean
) from public, anon;
grant execute on function public.create_asset(
  text, text, text, text, text, text, text, text, text, date, numeric,
  text, text, date, integer, numeric, text
) to authenticated, service_role;
grant execute on function public.update_asset(
  uuid, text, text, text, text, text, text, text, text, text, date, numeric,
  text, text, date, integer, numeric, text
) to authenticated, service_role;
grant execute on function public.archive_asset(uuid, text)
  to authenticated, service_role;
grant execute on function public.restore_asset(uuid)
  to authenticated, service_role;
grant execute on function public.search_assets(
  text, text, text, text, text, text, text, text, integer, integer, boolean
) to authenticated, service_role;

alter table public.assets enable row level security;
alter table public.asset_audit_logs enable row level security;

create policy assets_select_managers
on public.assets
for select
to authenticated
using ((select app_private.is_admin_or_asset_manager()));

create policy asset_audit_select_managers
on public.asset_audit_logs
for select
to authenticated
using ((select app_private.is_admin_or_asset_manager()));

revoke all on table public.assets from anon, authenticated;
revoke all on table public.asset_audit_logs from anon, authenticated;
grant select on table public.assets to authenticated;
grant select on table public.asset_audit_logs to authenticated;
grant all on table public.assets to service_role;
grant all on table public.asset_audit_logs to service_role;
