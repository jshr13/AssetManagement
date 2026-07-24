# Assignment and transfer

`assign_asset` accepts only an unarchived Available asset and an active target
profile. A row lock plus a partial unique index prevents concurrent duplicate
assignment. The RPC creates custody, changes the asset to Assigned, and audits
the event.

`transfer_asset` locks the asset and active assignment, rejects the current
assignee and any pending return, closes the prior assignment as Transferred,
creates the new active assignment, records the transfer, and audits it
atomically. Historical assignees keep history visibility but lose active-asset
visibility under RLS.
