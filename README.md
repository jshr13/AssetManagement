# AssetFlow

AssetFlow is a production-oriented asset management system for inventory,
custody, returns, depreciation, disposal, and audit history. Lifecycle changes
are atomic PostgreSQL RPC operations; authorization is enforced by both the
Next.js server layer and Supabase Row-Level Security (RLS).

## Technology

- Next.js 16 App Router, React 19, TypeScript
- Tailwind CSS 4 and shadcn/ui (Base UI)
- Supabase Auth and PostgreSQL
- Zod, React Hook Form, Decimal.js
- Vitest, Testing Library, Playwright, pgTAP-compatible SQL tests

## Prerequisites

- Node.js 22.13 or later
- npm
- A Supabase project, or Docker and Supabase CLI for local development

## Environment

Copy `.env.example` to `.env` and provide:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
PERSONAL_ACCESS_TOKEN
```

`PERSONAL_ACCESS_TOKEN` is optional for normal app runtime and is used only by
the Supabase CLI/management workflow. Never expose a service-role key to the
browser.

## Install and run

```bash
npm install
npx supabase start
npx supabase db reset
npm run dev
```

For a hosted project:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Open `http://localhost:3000`, register an account, and verify the email if email
confirmation is enabled.

## Create the first Admin

Registration always creates a least-privilege `User`. Promote the first trusted
operator directly in the Supabase SQL editor:

```sql
update public.profiles
set role = 'Admin'
where email = 'trusted-admin@example.com';
```

After the first Admin exists, role and activation changes are available in
`/users` and use the protected `admin_update_profile` RPC.

## Quality commands

```bash
npm run lint
npm run typecheck
npm test
npm run test:coverage
npm run test:e2e
npm run build
npx supabase test db
```

Playwright starts the production server automatically. Database tests expect a
local Supabase database with migrations applied.

## Deployment

1. Push the migrations to the production Supabase project.
2. Configure the two public Supabase environment variables in the hosting
   platform.
3. Add the production app URL and callback URL (`/auth/callback`) to Supabase
   Auth URL configuration.
4. Run lint, typecheck, tests, and `npm run build`.
5. Deploy the Next.js application to a Node-compatible platform such as Vercel.

Do not put the service-role key or CLI token in a client-visible environment
variable. Enable leaked-password protection and review Supabase security
advisors before launch.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database schema](docs/DATABASE_SCHEMA.md)
- [Authentication](docs/AUTHENTICATION.md)
- [Roles and permissions](docs/ROLES_AND_PERMISSIONS.md)
- [Asset lifecycle](docs/ASSET_LIFECYCLE.md)
- [Assignment and transfer](docs/ASSIGNMENT_AND_TRANSFER.md)
- [Return process](docs/RETURN_PROCESS.md)
- [Depreciation](docs/DEPRECIATION.md)
- [Disposal process](docs/DISPOSAL_PROCESS.md)
- [RLS policies](docs/RLS_POLICIES.md)
- [Testing](docs/TESTING.md)
