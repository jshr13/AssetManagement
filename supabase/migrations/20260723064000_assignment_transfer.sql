-- Phase 4: atomic assignment and transfer lifecycle.

create table public.asset_assignments (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id),
  assigned_to uuid not null references public.profiles(id),
  assigned_by uuid not null references public.profiles(id),
  assigned_at timestamptz not null default now(),
  expected_return_date date,
  returned_at timestamptz,
  status text not null default 'Active',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint asset_assignments_status_check
    check (status in ('Active', 'Returned', 'Transferred', 'Cancelled')),
  constraint asset_assignments_end_consistent check (
    (status = 'Active' and returned_at is null)
    or (status <> 'Active' and returned_at is not null)
  )
);

create unique index asset_assignments_one_active_per_asset_idx
  on public.asset_assignments (asset_id) where status = 'Active';
create index asset_assignments_assignee_status_idx
  on public.asset_assignments (assigned_to, status);
create index asset_assignments_asset_created_idx
  on public.asset_assignments (asset_id, assigned_at desc);
create index asset_assignments_expected_return_idx
  on public.asset_assignments (expected_return_date)
  where status = 'Active' and expected_return_date is not null;

create trigger asset_assignments_set_updated_at
before update on public.asset_assignments
for each row execute function app_private.set_updated_at();

create table public.asset_transfers (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id),
  previous_assignment_id uuid not null references public.asset_assignments(id),
  new_assignment_id uuid not null references public.asset_assignments(id),
  from_user_id uuid not null references public.profiles(id),
  to_user_id uuid not null references public.profiles(id),
  transferred_by uuid not null references public.profiles(id),
  transferred_at timestamptz not null default now(),
  reason text not null,
  notes text,
  constraint asset_transfers_different_users check (from_user_id <> to_user_id),
  constraint asset_transfers_reason_not_blank check (btrim(reason) <> '')
);

create index asset_transfers_asset_date_idx
  on public.asset_transfers (asset_id, transferred_at desc);
create index asset_transfers_from_user_idx on public.asset_transfers (from_user_id);
create index asset_transfers_to_user_idx on public.asset_transfers (to_user_id);

create or replace function public.assign_asset(
  p_asset_id uuid,
  p_assigned_to uuid,
  p_assigned_at timestamptz default now(),
  p_expected_return_date date default null,
  p_notes text default null
)
returns public.asset_assignments
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_asset public.assets;
  target_profile public.profiles;
  created_assignment public.asset_assignments;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;

  select * into locked_asset from public.assets
  where id = p_asset_id for update;
  if locked_asset.id is null then
    raise exception 'Asset not found' using errcode = 'P0002';
  end if;
  if locked_asset.status <> 'Available'
    or locked_asset.is_archived
    or locked_asset.disposed_at is not null then
    raise exception 'Only an active Available asset can be assigned'
      using errcode = '22023';
  end if;

  select * into target_profile from public.profiles
  where id = p_assigned_to for share;
  if target_profile.id is null or not target_profile.is_active then
    raise exception 'The selected user is not active' using errcode = '22023';
  end if;
  if p_expected_return_date is not null
    and p_expected_return_date < p_assigned_at::date then
    raise exception 'Expected return date cannot precede assignment date'
      using errcode = '22023';
  end if;

  insert into public.asset_assignments (
    asset_id, assigned_to, assigned_by, assigned_at, expected_return_date, notes
  ) values (
    p_asset_id, p_assigned_to, actor_id, coalesce(p_assigned_at, now()),
    p_expected_return_date, nullif(btrim(p_notes), '')
  ) returning * into created_assignment;

  update public.assets
  set status = 'Assigned', updated_by = actor_id
  where id = p_asset_id;

  perform app_private.write_asset_audit_log(
    p_asset_id,
    'Asset Assigned',
    format('Asset %s was assigned to %s', locked_asset.asset_code, target_profile.full_name),
    jsonb_build_object('status', locked_asset.status),
    jsonb_build_object('status', 'Assigned', 'assigned_to', p_assigned_to),
    jsonb_build_object('assignment_id', created_assignment.id)
  );

  return created_assignment;
end;
$$;

create or replace function public.transfer_asset(
  p_asset_id uuid,
  p_to_user_id uuid,
  p_reason text,
  p_notes text default null,
  p_expected_return_date date default null
)
returns public.asset_transfers
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_asset public.assets;
  current_assignment public.asset_assignments;
  target_profile public.profiles;
  created_assignment public.asset_assignments;
  created_transfer public.asset_transfers;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  if nullif(btrim(p_reason), '') is null then
    raise exception 'A transfer reason is required' using errcode = '22023';
  end if;

  select * into locked_asset from public.assets
  where id = p_asset_id for update;
  if locked_asset.id is null or locked_asset.status <> 'Assigned'
    or locked_asset.is_archived or locked_asset.disposed_at is not null then
    raise exception 'Asset is not eligible for transfer' using errcode = '22023';
  end if;

  select * into current_assignment from public.asset_assignments
  where asset_id = p_asset_id and status = 'Active' for update;
  if current_assignment.id is null then
    raise exception 'Active assignment not found' using errcode = 'P0002';
  end if;
  if current_assignment.assigned_to = p_to_user_id then
    raise exception 'Asset is already assigned to this user' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.asset_returns
    where assignment_id = current_assignment.id and status = 'Pending'
  ) then
    raise exception 'Asset cannot be transferred while a return is pending'
      using errcode = '22023';
  end if;

  select * into target_profile from public.profiles
  where id = p_to_user_id for share;
  if target_profile.id is null or not target_profile.is_active then
    raise exception 'The selected user is not active' using errcode = '22023';
  end if;

  update public.asset_assignments
  set status = 'Transferred', returned_at = now()
  where id = current_assignment.id;

  insert into public.asset_assignments (
    asset_id, assigned_to, assigned_by, assigned_at, expected_return_date, notes
  ) values (
    p_asset_id, p_to_user_id, actor_id, now(), p_expected_return_date,
    nullif(btrim(p_notes), '')
  ) returning * into created_assignment;

  insert into public.asset_transfers (
    asset_id, previous_assignment_id, new_assignment_id, from_user_id,
    to_user_id, transferred_by, reason, notes
  ) values (
    p_asset_id, current_assignment.id, created_assignment.id,
    current_assignment.assigned_to, p_to_user_id, actor_id, btrim(p_reason),
    nullif(btrim(p_notes), '')
  ) returning * into created_transfer;

  update public.assets set updated_by = actor_id where id = p_asset_id;

  perform app_private.write_asset_audit_log(
    p_asset_id,
    'Asset Transferred',
    format('Asset %s was transferred to %s', locked_asset.asset_code, target_profile.full_name),
    jsonb_build_object(
      'assignment_id', current_assignment.id,
      'assigned_to', current_assignment.assigned_to
    ),
    jsonb_build_object(
      'assignment_id', created_assignment.id,
      'assigned_to', p_to_user_id
    ),
    jsonb_build_object('transfer_id', created_transfer.id, 'reason', btrim(p_reason))
  );

  return created_transfer;
end;
$$;

revoke all on function public.assign_asset(uuid, uuid, timestamptz, date, text)
  from public, anon;
revoke all on function public.transfer_asset(uuid, uuid, text, text, date)
  from public, anon;
grant execute on function public.assign_asset(uuid, uuid, timestamptz, date, text)
  to authenticated, service_role;
grant execute on function public.transfer_asset(uuid, uuid, text, text, date)
  to authenticated, service_role;

alter table public.asset_assignments enable row level security;
alter table public.asset_transfers enable row level security;

drop policy if exists assets_select_managers on public.assets;
create policy assets_select_authorized
on public.assets for select to authenticated
using (
  (select app_private.is_admin_or_asset_manager())
  or exists (
    select 1 from public.asset_assignments
    where asset_assignments.asset_id = assets.id
      and asset_assignments.assigned_to = (select auth.uid())
      and asset_assignments.status = 'Active'
  )
);

create policy asset_assignments_select_authorized
on public.asset_assignments for select to authenticated
using (
  (select app_private.is_admin_or_asset_manager())
  or assigned_to = (select auth.uid())
);

create policy asset_transfers_select_authorized
on public.asset_transfers for select to authenticated
using (
  (select app_private.is_admin_or_asset_manager())
  or from_user_id = (select auth.uid())
  or to_user_id = (select auth.uid())
);

drop policy if exists asset_audit_select_managers on public.asset_audit_logs;
create policy asset_audit_select_authorized
on public.asset_audit_logs for select to authenticated
using (
  (select app_private.is_admin_or_asset_manager())
  or exists (
    select 1 from public.asset_assignments
    where asset_assignments.asset_id = asset_audit_logs.asset_id
      and asset_assignments.assigned_to = (select auth.uid())
  )
);

revoke all on table public.asset_assignments from anon, authenticated;
revoke all on table public.asset_transfers from anon, authenticated;
grant select on table public.asset_assignments to authenticated;
grant select on table public.asset_transfers to authenticated;
grant all on table public.asset_assignments to service_role;
grant all on table public.asset_transfers to service_role;
