# Testing

Run the local quality gate:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Vitest covers permission helpers, redirects, auth/asset schemas, and
depreciation boundaries including future service, salvage floors, missing
inputs, completed useful life, invalid values, and month-end anniversaries.

Playwright smoke tests public authentication behavior in desktop and mobile
Chromium. Set `E2E_BASE_URL` to reuse an existing server.

`npx supabase test db` runs schema-level pgTAP checks after a local database
reset. For release acceptance, create seeded Admin, Asset Manager, and User
accounts and manually or automatically verify concurrent assignment, transfer,
return approval/rejection, disposal blocking/completion, unrelated-asset RLS,
role immutability, and append-only audit logs.
