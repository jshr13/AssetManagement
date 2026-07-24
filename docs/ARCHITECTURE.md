# Architecture

AssetFlow uses feature folders for business code and App Router routes for
composition. Server Components read data through the cookie-bound Supabase
client. Client Components are limited to interactive forms and dialogs. Server
Actions validate untrusted form data with Zod before calling database RPCs.

```mermaid
flowchart LR
  B["Browser"] --> P["Next.js proxy"]
  P --> SC["Server Components / Actions"]
  SC --> A["Supabase Auth"]
  SC --> R["PostgreSQL RPCs"]
  R --> T["RLS-protected tables"]
  R --> L["Append-only audit log"]
```

Business boundaries live under `features/auth`, `assets`, `assignments`,
`returns`, `depreciation`, `disposals`, and `users`. Atomic lifecycle state
changes live in migrations rather than browser code. `dashboard_metrics`
consolidates role-aware metrics in one safe database round trip.
