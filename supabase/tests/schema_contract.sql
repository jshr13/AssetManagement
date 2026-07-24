begin;
select plan(18);

select has_table('public', 'profiles', 'profiles exists');
select has_table('public', 'assets', 'assets exists');
select has_table('public', 'asset_assignments', 'assignments exists');
select has_table('public', 'asset_transfers', 'transfers exists');
select has_table('public', 'asset_returns', 'returns exists');
select has_table('public', 'asset_disposals', 'disposals exists');
select has_table('public', 'asset_audit_logs', 'audit log exists');

select has_function('public', 'assign_asset', 'assignment RPC exists');
select has_function('public', 'transfer_asset', 'transfer RPC exists');
select has_function('public', 'request_asset_return', 'return request RPC exists');
select has_function('public', 'approve_asset_return', 'return approval RPC exists');
select has_function('public', 'complete_asset_disposal', 'disposal completion RPC exists');
select has_function('public', 'dashboard_metrics', 'dashboard RPC exists');

select has_index(
  'public', 'asset_assignments', 'asset_assignments_one_active_per_asset_idx',
  'one-active-assignment index exists'
);
select has_index(
  'public', 'asset_returns', 'asset_returns_one_pending_per_assignment_idx',
  'one-pending-return index exists'
);
select has_index(
  'public', 'asset_disposals', 'asset_disposals_one_open_per_asset_idx',
  'one-open-disposal index exists'
);
select table_privs_are(
  'authenticated', 'public', 'asset_audit_logs', array['SELECT'],
  'authenticated audit privileges are read-only'
);
select row_security_is_enabled('public', 'assets', 'assets RLS is enabled');

select * from finish();
rollback;
