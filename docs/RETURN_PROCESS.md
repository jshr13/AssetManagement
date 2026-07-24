# Return process

The active assignee or a manager can call `request_asset_return`, moving the
asset from Assigned to Return Requested. A unique partial index prevents
duplicate pending requests.

A manager may:

- Approve and complete: record condition, close custody, and route to Available
  or Under Maintenance.
- Reject: require a reason and restore Assigned while custody stays active.
- Cancel: the requester or a manager can cancel a still-pending request.

Each transition locks rows and appends an audit event. Review status, notes,
condition, reviewer, and timestamps are preserved.
