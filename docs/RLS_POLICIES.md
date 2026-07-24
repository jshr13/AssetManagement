# Row-Level Security

RLS is enabled on every public application table. Table mutation grants are
revoked for authenticated clients on lifecycle and audit tables.

- Profiles: self, Admin, or active users visible to Asset Managers; only
  personal fields are self-editable.
- Assets: managers see inventory; Users see assets with their own active
  assignment.
- Assignments/transfers: managers see all; involved users see their history.
- Returns: managers see all; requester/assignee sees connected requests.
- Disposals: managers only.
- Audit: managers see operational history; Users see history connected to their
  assigned assets. No authenticated client can insert, update, or delete logs.

Security-definer functions use `search_path = ''`, fully qualified names,
explicit execution grants, `auth.uid()`, active-profile role helpers, locks, and
state checks. RLS limits reads; RPC validation controls writes.
