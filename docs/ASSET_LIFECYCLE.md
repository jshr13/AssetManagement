# Asset lifecycle

```mermaid
stateDiagram-v2
  [*] --> Available
  Available --> Assigned: assign
  Assigned --> Assigned: transfer
  Assigned --> ReturnRequested: request return
  ReturnRequested --> Assigned: reject or cancel
  ReturnRequested --> Available: approve usable return
  ReturnRequested --> UnderMaintenance: approve repair/inspection
  Available --> Disposed: approved disposal completion
  UnderMaintenance --> Disposed: approved disposal completion
  Retired --> Disposed: approved disposal completion
  Disposed --> [*]
```

Lifecycle status cannot be changed by ordinary CRUD. RPCs lock the asset and
related workflow row, validate role/state, perform all updates, and append an
audit event in one transaction. `Disposed` is terminal. Archiving is separate
from lifecycle status and is limited to inactive inventory states.
