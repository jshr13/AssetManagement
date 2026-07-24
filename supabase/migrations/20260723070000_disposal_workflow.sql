-- Phases 6-7: database depreciation snapshot and controlled disposal.

create or replace function public.asset_depreciation_snapshot(
  p_purchase_price numeric,
  p_salvage_value numeric,
  p_useful_life_months integer,
  p_start_date date,
  p_as_of date default current_date
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  completed_months integer;
  depreciable numeric;
  monthly numeric;
  accumulated numeric;
  book numeric;
  anniversary date;
begin
  if p_purchase_price is null or p_salvage_value is null
    or p_useful_life_months is null or p_start_date is null
    or p_useful_life_months <= 0 or p_purchase_price < 0
    or p_salvage_value < 0 or p_salvage_value > p_purchase_price then
    return jsonb_build_object('calculable', false);
  end if;

  if p_as_of < p_start_date then
    completed_months := 0;
  else
    completed_months :=
      (extract(year from p_as_of)::integer - extract(year from p_start_date)::integer) * 12
      + extract(month from p_as_of)::integer - extract(month from p_start_date)::integer;
    anniversary := (
      date_trunc('month', p_as_of)::date
      + (least(
          extract(day from p_start_date)::integer,
          extract(day from (date_trunc('month', p_as_of) + interval '1 month - 1 day'))::integer
        ) - 1)
    )::date;
    if p_as_of < anniversary then
      completed_months := completed_months - 1;
    end if;
    completed_months := greatest(0, completed_months);
  end if;

  completed_months := least(completed_months, p_useful_life_months);
  depreciable := p_purchase_price - p_salvage_value;
  monthly := depreciable / p_useful_life_months;
  accumulated := least(depreciable, monthly * completed_months);
  book := greatest(p_salvage_value, p_purchase_price - accumulated);
  return jsonb_build_object(
    'calculable', true,
    'completed_months', completed_months,
    'remaining_months', greatest(0, p_useful_life_months - completed_months),
    'monthly_depreciation', round(monthly, 2),
    'accumulated_depreciation', round(accumulated, 2),
    'book_value', round(book, 2),
    'fully_depreciated', completed_months >= p_useful_life_months or book = p_salvage_value
  );
end;
$$;

create table public.asset_disposals (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id),
  requested_by uuid not null references public.profiles(id),
  requested_at timestamptz not null default now(),
  reason text not null,
  book_value numeric(12,2) not null,
  status text not null default 'Pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  review_notes text,
  completed_by uuid references public.profiles(id),
  completed_at timestamptz,
  disposal_method text,
  proceeds numeric(12,2),
  reference_number text,
  completion_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint asset_disposals_status_check
    check (status in ('Pending', 'Approved', 'Rejected', 'Completed', 'Cancelled')),
  constraint asset_disposals_reason_not_blank check (btrim(reason) <> ''),
  constraint asset_disposals_book_value_nonnegative check (book_value >= 0),
  constraint asset_disposals_proceeds_nonnegative check (proceeds is null or proceeds >= 0),
  constraint asset_disposals_method_check check (
    disposal_method is null
    or disposal_method in ('Sold', 'Donated', 'Recycled', 'Destroyed', 'Returned to Vendor', 'Other')
  ),
  constraint asset_disposals_review_consistent check (
    (status = 'Pending' and reviewed_by is null and reviewed_at is null)
    or (status = 'Cancelled' and (
      (reviewed_by is null and reviewed_at is null)
      or (reviewed_by is not null and reviewed_at is not null)
    ))
    or (status in ('Approved', 'Rejected', 'Completed')
      and reviewed_by is not null and reviewed_at is not null)
  ),
  constraint asset_disposals_completion_consistent check (
    (status = 'Completed' and completed_by is not null and completed_at is not null
      and disposal_method is not null)
    or (status <> 'Completed' and completed_by is null and completed_at is null)
  )
);

create unique index asset_disposals_one_open_per_asset_idx
  on public.asset_disposals (asset_id) where status in ('Pending', 'Approved');
create index asset_disposals_status_requested_idx
  on public.asset_disposals (status, requested_at desc);
create index asset_disposals_requester_idx on public.asset_disposals (requested_by);

create trigger asset_disposals_set_updated_at
before update on public.asset_disposals
for each row execute function app_private.set_updated_at();

create or replace function public.request_asset_disposal(
  p_asset_id uuid,
  p_reason text
)
returns public.asset_disposals
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_asset public.assets;
  snapshot jsonb;
  current_book_value numeric;
  created_disposal public.asset_disposals;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  if nullif(btrim(p_reason), '') is null then
    raise exception 'A disposal reason is required' using errcode = '22023';
  end if;
  select * into locked_asset from public.assets where id = p_asset_id for update;
  if locked_asset.id is null then
    raise exception 'Asset not found' using errcode = 'P0002';
  end if;
  if locked_asset.status not in ('Available', 'Under Maintenance', 'Retired')
    or locked_asset.is_archived or locked_asset.disposed_at is not null then
    raise exception 'Asset is not eligible for disposal review' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.asset_assignments
    where asset_id = p_asset_id and status = 'Active'
  ) then
    raise exception 'Assigned assets cannot enter disposal' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.asset_disposals
    where asset_id = p_asset_id and status in ('Pending', 'Approved')
  ) then
    raise exception 'An active disposal request already exists' using errcode = '23505';
  end if;

  snapshot := public.asset_depreciation_snapshot(
    locked_asset.purchase_price,
    locked_asset.salvage_value,
    locked_asset.useful_life_months,
    locked_asset.depreciation_start_date,
    current_date
  );
  current_book_value := case
    when coalesce((snapshot ->> 'calculable')::boolean, false)
    then (snapshot ->> 'book_value')::numeric
    else coalesce(locked_asset.purchase_price, 0)
  end;

  insert into public.asset_disposals (
    asset_id, requested_by, reason, book_value
  ) values (
    p_asset_id, actor_id, btrim(p_reason), current_book_value
  ) returning * into created_disposal;
  perform app_private.write_asset_audit_log(
    p_asset_id, 'Disposal Requested',
    format('Disposal review requested for asset %s', locked_asset.asset_code),
    null,
    jsonb_build_object('disposal_status', 'Pending'),
    jsonb_build_object('disposal_id', created_disposal.id, 'book_value', current_book_value)
  );
  return created_disposal;
end;
$$;

create or replace function public.approve_asset_disposal(
  p_disposal_id uuid,
  p_review_notes text default null
)
returns public.asset_disposals
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_disposal public.asset_disposals;
  approved public.asset_disposals;
begin
  if actor_id is null or not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  select * into locked_disposal from public.asset_disposals
  where id = p_disposal_id for update;
  if locked_disposal.id is null or locked_disposal.status <> 'Pending' then
    raise exception 'Pending disposal request not found' using errcode = 'P0002';
  end if;
  perform 1 from public.assets
  where id = locked_disposal.asset_id
    and status in ('Available', 'Under Maintenance', 'Retired')
    and disposed_at is null
  for update;
  if not found then
    raise exception 'Asset is no longer eligible for disposal' using errcode = '22023';
  end if;
  update public.asset_disposals
  set status = 'Approved', reviewed_by = actor_id, reviewed_at = now(),
      review_notes = nullif(btrim(p_review_notes), '')
  where id = p_disposal_id returning * into approved;
  perform app_private.write_asset_audit_log(
    locked_disposal.asset_id, 'Disposal Approved', 'Disposal request was approved',
    jsonb_build_object('disposal_status', 'Pending'),
    jsonb_build_object('disposal_status', 'Approved'),
    jsonb_build_object('disposal_id', p_disposal_id)
  );
  return approved;
end;
$$;

create or replace function public.reject_asset_disposal(
  p_disposal_id uuid,
  p_review_notes text
)
returns public.asset_disposals
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_disposal public.asset_disposals;
  rejected public.asset_disposals;
begin
  if actor_id is null or not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  if nullif(btrim(p_review_notes), '') is null then
    raise exception 'A rejection reason is required' using errcode = '22023';
  end if;
  select * into locked_disposal from public.asset_disposals
  where id = p_disposal_id for update;
  if locked_disposal.id is null or locked_disposal.status <> 'Pending' then
    raise exception 'Pending disposal request not found' using errcode = 'P0002';
  end if;
  update public.asset_disposals
  set status = 'Rejected', reviewed_by = actor_id, reviewed_at = now(),
      review_notes = btrim(p_review_notes)
  where id = p_disposal_id returning * into rejected;
  perform app_private.write_asset_audit_log(
    locked_disposal.asset_id, 'Disposal Rejected', 'Disposal request was rejected',
    jsonb_build_object('disposal_status', 'Pending'),
    jsonb_build_object('disposal_status', 'Rejected'),
    jsonb_build_object('disposal_id', p_disposal_id, 'reason', btrim(p_review_notes))
  );
  return rejected;
end;
$$;

create or replace function public.cancel_asset_disposal(p_disposal_id uuid)
returns public.asset_disposals
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_disposal public.asset_disposals;
  cancelled public.asset_disposals;
begin
  if actor_id is null or not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  select * into locked_disposal from public.asset_disposals
  where id = p_disposal_id for update;
  if locked_disposal.id is null or locked_disposal.status not in ('Pending', 'Approved') then
    raise exception 'Open disposal request not found' using errcode = 'P0002';
  end if;
  if locked_disposal.requested_by <> actor_id and not (select app_private.is_admin()) then
    raise exception 'Only the requester or an administrator can cancel this request'
      using errcode = '42501';
  end if;
  update public.asset_disposals
  set status = 'Cancelled',
      reviewed_by = case when status = 'Approved' then reviewed_by else null end,
      reviewed_at = case when status = 'Approved' then reviewed_at else null end
  where id = p_disposal_id returning * into cancelled;
  perform app_private.write_asset_audit_log(
    locked_disposal.asset_id, 'Disposal Cancelled', 'Disposal request was cancelled',
    jsonb_build_object('disposal_status', locked_disposal.status),
    jsonb_build_object('disposal_status', 'Cancelled'),
    jsonb_build_object('disposal_id', p_disposal_id)
  );
  return cancelled;
end;
$$;

create or replace function public.complete_asset_disposal(
  p_disposal_id uuid,
  p_disposal_method text,
  p_proceeds numeric default null,
  p_reference_number text default null,
  p_completion_notes text default null
)
returns public.asset_disposals
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_disposal public.asset_disposals;
  locked_asset public.assets;
  completed public.asset_disposals;
begin
  if actor_id is null or not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  if p_disposal_method not in ('Sold', 'Donated', 'Recycled', 'Destroyed', 'Returned to Vendor', 'Other') then
    raise exception 'Select a valid disposal method' using errcode = '22023';
  end if;
  if p_proceeds is not null and p_proceeds < 0 then
    raise exception 'Proceeds cannot be negative' using errcode = '22023';
  end if;

  select * into locked_disposal from public.asset_disposals
  where id = p_disposal_id for update;
  if locked_disposal.id is null or locked_disposal.status <> 'Approved' then
    raise exception 'Approved disposal request not found' using errcode = 'P0002';
  end if;
  select * into locked_asset from public.assets
  where id = locked_disposal.asset_id for update;
  if locked_asset.disposed_at is not null or locked_asset.status = 'Disposed' then
    raise exception 'Asset is already disposed' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.asset_assignments
    where asset_id = locked_asset.id and status = 'Active'
  ) then
    raise exception 'Disposal cannot complete with an active assignment'
      using errcode = '22023';
  end if;

  update public.asset_disposals
  set status = 'Completed',
      completed_by = actor_id,
      completed_at = now(),
      disposal_method = p_disposal_method,
      proceeds = p_proceeds,
      reference_number = nullif(btrim(p_reference_number), ''),
      completion_notes = nullif(btrim(p_completion_notes), '')
  where id = p_disposal_id returning * into completed;
  update public.assets
  set status = 'Disposed',
      disposed_at = now(),
      updated_by = actor_id,
      is_archived = false,
      archived_at = null,
      archived_by = null
  where id = locked_asset.id;
  perform app_private.write_asset_audit_log(
    locked_asset.id, 'Disposal Completed',
    format('Asset %s was permanently disposed', locked_asset.asset_code),
    jsonb_build_object('status', locked_asset.status),
    jsonb_build_object('status', 'Disposed'),
    jsonb_build_object(
      'disposal_id', p_disposal_id,
      'method', p_disposal_method,
      'proceeds', p_proceeds,
      'reference_number', nullif(btrim(p_reference_number), '')
    )
  );
  return completed;
end;
$$;

revoke all on function public.asset_depreciation_snapshot(numeric, numeric, integer, date, date)
  from public, anon;
grant execute on function public.asset_depreciation_snapshot(numeric, numeric, integer, date, date)
  to authenticated, service_role;
revoke all on function public.request_asset_disposal(uuid, text) from public, anon;
revoke all on function public.approve_asset_disposal(uuid, text) from public, anon;
revoke all on function public.reject_asset_disposal(uuid, text) from public, anon;
revoke all on function public.cancel_asset_disposal(uuid) from public, anon;
revoke all on function public.complete_asset_disposal(uuid, text, numeric, text, text)
  from public, anon;
grant execute on function public.request_asset_disposal(uuid, text) to authenticated, service_role;
grant execute on function public.approve_asset_disposal(uuid, text) to authenticated, service_role;
grant execute on function public.reject_asset_disposal(uuid, text) to authenticated, service_role;
grant execute on function public.cancel_asset_disposal(uuid) to authenticated, service_role;
grant execute on function public.complete_asset_disposal(uuid, text, numeric, text, text)
  to authenticated, service_role;

alter table public.asset_disposals enable row level security;
create policy asset_disposals_select_managers
on public.asset_disposals for select to authenticated
using ((select app_private.is_admin_or_asset_manager()));
revoke all on table public.asset_disposals from anon, authenticated;
grant select on table public.asset_disposals to authenticated;
grant all on table public.asset_disposals to service_role;
