# Authentication

Email/password registration and login use Supabase Auth. The database trigger
`handle_new_user` creates a profile with role `User`; client metadata cannot
grant a privileged role. The callback accepts PKCE codes and email
`token_hash` links.

Next.js `proxy.ts` refreshes/validates Auth claims for protected route prefixes.
Server authorization uses `getClaims()` and then loads the active profile from
the database. Page-level role checks improve UX, while RLS and RPC permission
checks are authoritative.

Inactive profiles are denied protected access. Logout is a Server Action.
Configure allowed site and redirect URLs in Supabase Auth for every deployed
environment.
