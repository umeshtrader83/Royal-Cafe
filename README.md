# Royal Cafe Kuwait

Next.js App Router, React, Supabase Auth and PostgreSQL. Supabase stores products, prices, inventory and account roles. The shopping bag stays in the browser. Customers sign in with Supabase Auth. Both roles use individual Supabase Auth accounts.

## Setup

Use Node.js 24 and pnpm 11. Install with `pnpm install --frozen-lockfile`.

1. Provide NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local.  Never commit either file.
2. For this provisioned project, preserve the existing CAFE_STORE_SECRET from .env.local and use the same value on the server in every deployment. Never prefix this secret with NEXT_PUBLIC_. Back it up securely. The live database stores only its hash.
3. **New Supabase projects only** — run `node --env-file=.env.local supabase/prepare.mjs` once. Apply the resulting supabase/setup.local.sql in the project SQL editor. The migration template has a placeholder and requires that preparation step. Do not reapply it to an existing project.
4. Apply supabase/migrations/20261218_shop.sql followed by supabase/migrations/20261218_accounts.sql on new projects. Disable Confirm email in Supabase Auth for immediate signup. Set SITE_URL to the production HTTPS origin without a trailing slash.
5. Run `pnpm dev` locally, or `pnpm build` then `pnpm start`. Both use http://127.0.0.1:3031. Sign in with an admin account to reach /admin.

The proxy refreshes Supabase sessions. All data operations pass through Next.js and the cafe_store database function. Direct table access by anonymous and authenticated clients is disabled. The dashboard shows 200 recent records. Use a trusted proxy that sets the forwarded client address and shared rate limits when running multiple instances.

## Roles and stock

New accounts default to user in public.cafe_users. To provision an admin, create the account with a password in Supabase Auth and set role to admin in public.cafe_users for that exact Auth UUID. Never rely on a self-registered email address to establish ownership. Both roles use the same sign-in form. Admins can view roles in the Users tab.

Products use integer fils. Empty stock means unlimited, zero means sold out. Deletion archives a product and restoration returns it hidden. New orders snapshot prices and reserve stock. Cancellation restores tracked stock. Reconcile pending card payments manually. Test with node supabase/shop-test.mjs.

## Before accepting orders

Confirm the provisional branding, ingredient and allergen information, pickup address, delivery area, fees, opening hours, and table capacity. The sample allows six one-hour bookings per slot, up to eight guests per table, in Kuwait time. Edit lib/menu.mjs for prices in fils. Update lib/service.mjs and app/page.jsx together for delivery and booking rules.

Cash orders are recorded locally. Staff manage delivery manually. No courier dispatch, SMS, account recovery, or automatic refunds are connected.

For Tap, set SITE_URL to the public HTTPS origin without a trailing slash and TAP_SECRET to a test secret in .env. Proxy HTTPS to the loopback server, including POST /tap. Restart and test successful, declined, interrupted and duplicate callbacks. Confirm KNET and card availability with the merchant account before switching to live credentials. The server retrieves the charge and checks currency and amount before releasing a paid order. Failed or abandoned payments may remain pending and require reconciliation. Review authentication, logging, privacy, backup recovery and abuse controls before deployment.

## Testing

Run `node supabase/test.mjs` to exercise PostgreSQL permissions, booking capacity, verified reviews and legacy gateway behavior. After a build, run `pnpm test` with Edge installed. It uses an isolated local Auth and REST test server backed by PGlite on a random loopback port. No live authentication emails or payments are sent. SUPABASE_SERVER_URL is a server-only test override and should be unset in deployments.
