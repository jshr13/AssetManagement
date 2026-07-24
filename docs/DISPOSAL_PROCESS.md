# Disposal process

Available, Under Maintenance, or Retired assets without active custody may be
submitted for disposal review. The request stores the server-calculated book
value and a documented reason. A partial unique index prevents another pending
or approved request.

Approval is intentionally separate from completion. Completion requires a
method, optional proceeds/reference, completion notes, and explicit `DISPOSE`
confirmation in the UI. `complete_asset_disposal` locks the asset, verifies no
active assignment, records completion, and sets the terminal Disposed state.
The action is irreversible; all lifecycle and audit history remains.
