# Database schema

```mermaid
erDiagram
  PROFILES ||--o{ ASSETS : creates
  PROFILES ||--o{ ASSET_ASSIGNMENTS : receives
  ASSETS ||--o{ ASSET_ASSIGNMENTS : has
  ASSETS ||--o{ ASSET_TRANSFERS : has
  ASSET_ASSIGNMENTS ||--o{ ASSET_TRANSFERS : transitions
  ASSETS ||--o{ ASSET_RETURNS : has
  ASSET_ASSIGNMENTS ||--o{ ASSET_RETURNS : closes
  ASSETS ||--o{ ASSET_DISPOSALS : has
  ASSETS ||--o{ ASSET_AUDIT_LOGS : records
  PROFILES ||--o{ ASSET_AUDIT_LOGS : acts
```

`profiles` mirrors an Auth user and defaults to `User`. `assets` is the
authoritative inventory. Partial unique indexes permit only one active
assignment per asset, one pending return per assignment, and one pending or
approved disposal per asset. Lifecycle tables are read through RLS and mutated
only through RPCs. Monetary fields use `numeric(12,2)`.

Migrations in `supabase/migrations` are ordered by phase and are the source of
truth. Do not edit a migration already applied to a shared environment; add a
new forward migration.
