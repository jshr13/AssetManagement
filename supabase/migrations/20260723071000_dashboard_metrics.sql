-- Phase 8: one role-aware dashboard RPC, avoiding metric-by-metric round trips.

create or replace function public.dashboard_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor_id uuid := (select auth.uid());
  actor_role text := (select app_private.current_profile_role());
  result jsonb;
begin
  if actor_id is null or actor_role is null then
    raise exception 'An active authenticated profile is required' using errcode = '28000';
  end if;

  if actor_role in ('Admin', 'Asset Manager') then
    select jsonb_build_object(
      'scope', 'management',
      'total_assets', count(*) filter (where not assets.is_archived),
      'available_assets', count(*) filter (where assets.status = 'Available' and not assets.is_archived),
      'assigned_assets', count(*) filter (where assets.status in ('Assigned', 'Return Requested') and not assets.is_archived),
      'maintenance_assets', count(*) filter (where assets.status = 'Under Maintenance' and not assets.is_archived),
      'retired_assets', count(*) filter (where assets.status = 'Retired' and not assets.is_archived),
      'disposed_assets', count(*) filter (where assets.status = 'Disposed'),
      'fully_depreciated_assets', count(*) filter (
        where coalesce((public.asset_depreciation_snapshot(
          assets.purchase_price, assets.salvage_value, assets.useful_life_months,
          assets.depreciation_start_date, current_date
        ) ->> 'fully_depreciated')::boolean, false)
        and assets.status <> 'Disposed'
      ),
      'approaching_end_of_life', count(*) filter (
        where coalesce((public.asset_depreciation_snapshot(
          assets.purchase_price, assets.salvage_value, assets.useful_life_months,
          assets.depreciation_start_date, current_date
        ) ->> 'remaining_months')::integer, 999999) between 1 and 6
        and assets.status <> 'Disposed'
      ),
      'pending_returns', (select count(*) from public.asset_returns where status = 'Pending'),
      'pending_disposals', (select count(*) from public.asset_disposals where status = 'Pending')
    ) into result
    from public.assets;

    result := result || jsonb_build_object(
      'recent_activity',
      coalesce((
        select jsonb_agg(activity order by activity.created_at desc)
        from (
          select logs.id, logs.asset_id, logs.event_type, logs.description, logs.created_at
          from public.asset_audit_logs as logs
          order by logs.created_at desc
          limit 8
        ) as activity
      ), '[]'::jsonb)
    );
  else
    result := jsonb_build_object(
      'scope', 'user',
      'assigned_to_me', (
        select count(*) from public.asset_assignments
        where assigned_to = actor_id and status = 'Active'
      ),
      'pending_returns', (
        select count(*) from public.asset_returns
        join public.asset_assignments
          on asset_assignments.id = asset_returns.assignment_id
        where asset_assignments.assigned_to = actor_id
          and asset_returns.status = 'Pending'
      ),
      'recently_returned', (
        select count(*) from public.asset_assignments
        where assigned_to = actor_id and status = 'Returned'
          and returned_at >= now() - interval '30 days'
      ),
      'upcoming_returns', coalesce((
        select jsonb_agg(items order by items.expected_return_date)
        from (
          select assignments.id, assignments.asset_id,
            assignments.expected_return_date, assets.asset_code, assets.asset_name
          from public.asset_assignments as assignments
          join public.assets as assets on assets.id = assignments.asset_id
          where assignments.assigned_to = actor_id
            and assignments.status = 'Active'
            and assignments.expected_return_date is not null
          order by assignments.expected_return_date
          limit 8
        ) as items
      ), '[]'::jsonb)
    );
  end if;

  return result;
end;
$$;

revoke all on function public.dashboard_metrics() from public, anon;
grant execute on function public.dashboard_metrics() to authenticated, service_role;
