-- Phase 5: return request and review workflow.

create table public.asset_returns (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id),
  assignment_id uuid not null references public.asset_assignments(id),
  requested_by uuid not null references public.profiles(id),
  requested_at timestamptz not null default now(),
  request_notes text,
  status text not null default 'Pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  review_notes text,
  return_condition text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint asset_returns_status_check
    check (status in ('Pending', 'Approved', 'Rejected', 'Cancelled', 'Completed')),
  constraint asset_returns_condition_check check (
    return_condition is null
    or return_condition in ('New', 'Good', 'Fair', 'Damaged', 'For Repair', 'Unserviceable')
  ),
  constraint asset_returns_review_consistent check (
    (status = 'Pending' and reviewed_by is null and reviewed_at is null)
    or (status = 'Cancelled' and reviewed_by is null and reviewed_at is null)
    or (status in ('Approved', 'Rejected', 'Completed')
      and reviewed_by is not null and reviewed_at is not null)
  ),
  constraint asset_returns_completion_consistent check (
    (status = 'Completed' and completed_at is not null and return_condition is not null)
    or (status <> 'Completed' and completed_at is null)
  )
);

create unique index asset_returns_one_pending_per_assignment_idx
  on public.asset_returns (assignment_id) where status = 'Pending';
create index asset_returns_status_requested_idx
  on public.asset_returns (status, requested_at desc);
create index asset_returns_asset_idx on public.asset_returns (asset_id);
create index asset_returns_requester_idx on public.asset_returns (requested_by);

create trigger asset_returns_set_updated_at
before update on public.asset_returns
for each row execute function app_private.set_updated_at();

create or replace function public.request_asset_return(
  p_asset_id uuid,
  p_request_notes text default null
)
returns public.asset_returns
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_asset public.assets;
  active_assignment public.asset_assignments;
  created_return public.asset_returns;
begin
  if actor_id is null or (select app_private.current_profile_role()) is null then
    raise exception 'An active authenticated profile is required' using errcode = '28000';
  end if;

  select * into locked_asset from public.assets
  where id = p_asset_id for update;
  if locked_asset.id is null or locked_asset.status <> 'Assigned'
    or locked_asset.is_archived or locked_asset.disposed_at is not null then
    raise exception 'Asset is not eligible for return' using errcode = '22023';
  end if;

  select * into active_assignment from public.asset_assignments
  where asset_id = p_asset_id and status = 'Active' for update;
  if active_assignment.id is null then
    raise exception 'Active assignment not found' using errcode = 'P0002';
  end if;
  if active_assignment.assigned_to <> actor_id
    and not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Only the assignee or an asset manager may request this return'
      using errcode = '42501';
  end if;
  if exists (
    select 1 from public.asset_returns
    where assignment_id = active_assignment.id and status = 'Pending'
  ) then
    raise exception 'A return request is already pending' using errcode = '23505';
  end if;

  insert into public.asset_returns (
    asset_id, assignment_id, requested_by, request_notes
  ) values (
    p_asset_id, active_assignment.id, actor_id, nullif(btrim(p_request_notes), '')
  ) returning * into created_return;

  update public.assets
  set status = 'Return Requested', updated_by = actor_id
  where id = p_asset_id;

  perform app_private.write_asset_audit_log(
    p_asset_id,
    'Return Requested',
    format('A return was requested for asset %s', locked_asset.asset_code),
    jsonb_build_object('status', 'Assigned'),
    jsonb_build_object('status', 'Return Requested'),
    jsonb_build_object('return_id', created_return.id, 'assignment_id', active_assignment.id)
  );
  return created_return;
end;
$$;

create or replace function public.approve_asset_return(
  p_return_id uuid,
  p_return_condition text,
  p_requires_maintenance boolean,
  p_review_notes text default null
)
returns public.asset_returns
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_return public.asset_returns;
  locked_asset public.assets;
  completed_return public.asset_returns;
  next_status text;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  if p_return_condition not in ('New', 'Good', 'Fair', 'Damaged', 'For Repair', 'Unserviceable') then
    raise exception 'Select a valid return condition' using errcode = '22023';
  end if;

  select * into locked_return from public.asset_returns
  where id = p_return_id for update;
  if locked_return.id is null or locked_return.status <> 'Pending' then
    raise exception 'Pending return request not found' using errcode = 'P0002';
  end if;
  select * into locked_asset from public.assets
  where id = locked_return.asset_id for update;
  if locked_asset.status <> 'Return Requested' or locked_asset.disposed_at is not null then
    raise exception 'Asset is no longer eligible for return completion'
      using errcode = '22023';
  end if;

  update public.asset_assignments
  set status = 'Returned', returned_at = now()
  where id = locked_return.assignment_id and status = 'Active';
  if not found then
    raise exception 'Active assignment not found' using errcode = 'P0002';
  end if;

  next_status := case
    when p_requires_maintenance
      or p_return_condition in ('Damaged', 'For Repair', 'Unserviceable')
    then 'Under Maintenance'
    else 'Available'
  end;

  update public.asset_returns
  set status = 'Completed',
      reviewed_by = actor_id,
      reviewed_at = now(),
      review_notes = nullif(btrim(p_review_notes), ''),
      return_condition = p_return_condition,
      completed_at = now()
  where id = p_return_id
  returning * into completed_return;

  update public.assets
  set status = next_status,
      condition = p_return_condition,
      updated_by = actor_id
  where id = locked_return.asset_id;

  perform app_private.write_asset_audit_log(
    locked_return.asset_id,
    'Return Approved',
    format('Return completed; asset %s is now %s', locked_asset.asset_code, next_status),
    jsonb_build_object('status', 'Return Requested'),
    jsonb_build_object('status', next_status, 'condition', p_return_condition),
    jsonb_build_object('return_id', p_return_id, 'assignment_id', locked_return.assignment_id)
  );
  return completed_return;
end;
$$;

create or replace function public.reject_asset_return(
  p_return_id uuid,
  p_review_notes text
)
returns public.asset_returns
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_return public.asset_returns;
  rejected_return public.asset_returns;
begin
  if actor_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'Asset management permission required' using errcode = '42501';
  end if;
  if nullif(btrim(p_review_notes), '') is null then
    raise exception 'A rejection reason is required' using errcode = '22023';
  end if;

  select * into locked_return from public.asset_returns
  where id = p_return_id for update;
  if locked_return.id is null or locked_return.status <> 'Pending' then
    raise exception 'Pending return request not found' using errcode = 'P0002';
  end if;
  perform 1 from public.assets
  where id = locked_return.asset_id and status = 'Return Requested' for update;
  if not found then
    raise exception 'Asset is no longer awaiting return' using errcode = '22023';
  end if;

  update public.asset_returns
  set status = 'Rejected', reviewed_by = actor_id, reviewed_at = now(),
      review_notes = btrim(p_review_notes)
  where id = p_return_id returning * into rejected_return;
  update public.assets
  set status = 'Assigned', updated_by = actor_id
  where id = locked_return.asset_id;

  perform app_private.write_asset_audit_log(
    locked_return.asset_id, 'Return Rejected',
    'Return request was rejected',
    jsonb_build_object('status', 'Return Requested'),
    jsonb_build_object('status', 'Assigned'),
    jsonb_build_object('return_id', p_return_id, 'reason', btrim(p_review_notes))
  );
  return rejected_return;
end;
$$;

create or replace function public.cancel_asset_return(p_return_id uuid)
returns public.asset_returns
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  locked_return public.asset_returns;
  cancelled_return public.asset_returns;
begin
  if actor_id is null or (select app_private.current_profile_role()) is null then
    raise exception 'An active authenticated profile is required' using errcode = '28000';
  end if;
  select * into locked_return from public.asset_returns
  where id = p_return_id for update;
  if locked_return.id is null or locked_return.status <> 'Pending' then
    raise exception 'Pending return request not found' using errcode = 'P0002';
  end if;
  if locked_return.requested_by <> actor_id
    and not (select app_private.is_admin_or_asset_manager()) then
    raise exception 'You cannot cancel this return request' using errcode = '42501';
  end if;
  perform 1 from public.assets
  where id = locked_return.asset_id and status = 'Return Requested' for update;
  if not found then
    raise exception 'Asset is no longer awaiting return' using errcode = '22023';
  end if;

  update public.asset_returns set status = 'Cancelled'
  where id = p_return_id returning * into cancelled_return;
  update public.assets set status = 'Assigned', updated_by = actor_id
  where id = locked_return.asset_id;
  perform app_private.write_asset_audit_log(
    locked_return.asset_id, 'Return Cancelled', 'Return request was cancelled',
    jsonb_build_object('status', 'Return Requested'),
    jsonb_build_object('status', 'Assigned'),
    jsonb_build_object('return_id', p_return_id)
  );
  return cancelled_return;
end;
$$;

revoke all on function public.request_asset_return(uuid, text) from public, anon;
revoke all on function public.approve_asset_return(uuid, text, boolean, text) from public, anon;
revoke all on function public.reject_asset_return(uuid, text) from public, anon;
revoke all on function public.cancel_asset_return(uuid) from public, anon;
grant execute on function public.request_asset_return(uuid, text) to authenticated, service_role;
grant execute on function public.approve_asset_return(uuid, text, boolean, text) to authenticated, service_role;
grant execute on function public.reject_asset_return(uuid, text) to authenticated, service_role;
grant execute on function public.cancel_asset_return(uuid) to authenticated, service_role;

alter table public.asset_returns enable row level security;
create policy asset_returns_select_authorized
on public.asset_returns for select to authenticated
using (
  (select app_private.is_admin_or_asset_manager())
  or requested_by = (select auth.uid())
  or exists (
    select 1 from public.asset_assignments
    where asset_assignments.id = asset_returns.assignment_id
      and asset_assignments.assigned_to = (select auth.uid())
  )
);

revoke all on table public.asset_returns from anon, authenticated;
grant select on table public.asset_returns to authenticated;
grant all on table public.asset_returns to service_role;
