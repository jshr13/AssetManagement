-- Phase 9: lifecycle-aware inventory search and final security hardening.

drop function if exists public.search_assets(
  text, text, text, text, text, text, text, text, integer, integer, boolean
);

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
  p_include_archived boolean default false,
  p_financial text default null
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
  current_assignee text,
  book_value numeric,
  fully_depreciated boolean,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with inventory as (
    select
      assets.*,
      profiles.full_name as current_assignee,
      coalesce((snapshot.value ->> 'calculable')::boolean, false) as depreciation_calculable,
      case
        when coalesce((snapshot.value ->> 'calculable')::boolean, false)
        then (snapshot.value ->> 'book_value')::numeric
        else null
      end as calculated_book_value,
      coalesce((snapshot.value ->> 'fully_depreciated')::boolean, false)
        as is_fully_depreciated
    from public.assets as assets
    left join public.asset_assignments as assignments
      on assignments.asset_id = assets.id and assignments.status = 'Active'
    left join public.profiles as profiles on profiles.id = assignments.assigned_to
    cross join lateral (
      select public.asset_depreciation_snapshot(
        assets.purchase_price, assets.salvage_value, assets.useful_life_months,
        assets.depreciation_start_date, current_date
      ) as value
    ) as snapshot
  )
  select
    inventory.id,
    inventory.asset_code,
    inventory.asset_name,
    inventory.description,
    inventory.asset_type,
    inventory.category,
    inventory.brand,
    inventory.model,
    inventory.serial_number,
    inventory.status,
    inventory.condition,
    inventory.purchase_date,
    inventory.purchase_price,
    inventory.location,
    inventory.depreciation_start_date,
    inventory.useful_life_months,
    inventory.salvage_value,
    inventory.is_archived,
    inventory.created_at,
    inventory.updated_at,
    inventory.current_assignee,
    inventory.calculated_book_value,
    inventory.is_fully_depreciated,
    count(*) over() as total_count
  from inventory
  where (p_include_archived or inventory.is_archived = false)
    and (
      nullif(btrim(p_search), '') is null
      or inventory.asset_code ilike '%' || btrim(p_search) || '%'
      or inventory.asset_name ilike '%' || btrim(p_search) || '%'
      or coalesce(inventory.serial_number, '') ilike '%' || btrim(p_search) || '%'
      or coalesce(inventory.brand, '') ilike '%' || btrim(p_search) || '%'
      or coalesce(inventory.model, '') ilike '%' || btrim(p_search) || '%'
      or coalesce(inventory.current_assignee, '') ilike '%' || btrim(p_search) || '%'
    )
    and (nullif(p_status, '') is null or inventory.status = p_status)
    and (nullif(p_asset_type, '') is null or inventory.asset_type = p_asset_type)
    and (nullif(p_category, '') is null or inventory.category = p_category)
    and (nullif(p_condition, '') is null or inventory.condition = p_condition)
    and (
      nullif(btrim(p_location), '') is null
      or coalesce(inventory.location, '') ilike '%' || btrim(p_location) || '%'
    )
    and (
      nullif(p_financial, '') is null
      or (p_financial = 'fully_depreciated' and inventory.is_fully_depreciated)
      or (
        p_financial = 'disposal_eligible'
        and inventory.status in ('Available', 'Under Maintenance', 'Retired')
        and (
          inventory.is_fully_depreciated
          or inventory.status = 'Retired'
          or inventory.condition in ('Damaged', 'For Repair', 'Unserviceable')
        )
      )
      or (p_financial = 'not_calculable' and not inventory.depreciation_calculable)
    )
  order by
    case when p_sort = 'asset_code' and p_direction = 'asc' then inventory.asset_code end asc,
    case when p_sort = 'asset_code' and p_direction = 'desc' then inventory.asset_code end desc,
    case when p_sort = 'asset_name' and p_direction = 'asc' then inventory.asset_name end asc,
    case when p_sort = 'asset_name' and p_direction = 'desc' then inventory.asset_name end desc,
    case when p_sort = 'status' and p_direction = 'asc' then inventory.status end asc,
    case when p_sort = 'status' and p_direction = 'desc' then inventory.status end desc,
    case when p_sort = 'purchase_date' and p_direction = 'asc' then inventory.purchase_date end asc nulls last,
    case when p_sort = 'purchase_date' and p_direction = 'desc' then inventory.purchase_date end desc nulls last,
    case when p_sort = 'book_value' and p_direction = 'asc' then inventory.calculated_book_value end asc nulls last,
    case when p_sort = 'book_value' and p_direction = 'desc' then inventory.calculated_book_value end desc nulls last,
    case when p_sort = 'created_at' and p_direction = 'asc' then inventory.created_at end asc,
    case when p_sort = 'created_at' and p_direction = 'desc' then inventory.created_at end desc,
    inventory.created_at desc
  limit greatest(1, least(coalesce(p_page_size, 20), 100))
  offset (greatest(coalesce(p_page, 1), 1) - 1)
    * greatest(1, least(coalesce(p_page_size, 20), 100));
$$;

revoke all on function public.search_assets(
  text, text, text, text, text, text, text, text, integer, integer, boolean, text
) from public, anon;
grant execute on function public.search_assets(
  text, text, text, text, text, text, text, text, integer, integer, boolean, text
) to authenticated, service_role;

-- Lifecycle tables remain RPC-only for mutation and audit data stays append-only.
revoke insert, update, delete on public.asset_assignments from authenticated;
revoke insert, update, delete on public.asset_transfers from authenticated;
revoke insert, update, delete on public.asset_returns from authenticated;
revoke insert, update, delete on public.asset_disposals from authenticated;
revoke insert, update, delete on public.asset_audit_logs from authenticated;
