# Churn Kuwait

Next.js App Router and React run the storefront. Next.js route handlers serve the existing JSON API and the Tap callback. A persistent Node.js host with writable storage is required for SQLite.

## Setup

Use Node.js 24 and pnpm 11. Run `pnpm install --frozen-lockfile`. Create a private .env file with ADMIN_PASSWORD set to a unique value of at least 12 characters. Keep an existing .env and cafe.db in the project root when upgrading.

- Run `pnpm dev` for development.
- Run `pnpm build` followed by `pnpm start` for production.
- Both commands use http://127.0.0.1:3031. Stop the previous server before switching modes.
- Choose Sign in → Admin login for staff access. Refresh the account panel to check activity.

The SQLite database defaults to cafe.db. Keep it on persistent storage and back it up using SQLite backup tools. This is a single-server build. For multiple instances migrate the records and sessions to a shared transactional database and replace process-local throttling with shared rate limits. The dashboard returns the latest 200 records.

## Before accepting orders

Confirm the provisional branding, ingredient and allergen information, pickup address, delivery area, fees, opening hours, and table capacity. The sample allows six one-hour bookings per slot, up to eight guests per table, in Kuwait time. Edit lib/menu.mjs for prices in fils. Update lib/service.mjs and app/page.jsx together for delivery and booking rules.

Cash orders are recorded locally. Staff manage delivery manually. No courier dispatch, SMS, account recovery, or automatic refunds are connected.

For Tap, set SITE_URL to the public HTTPS origin without a trailing slash and TAP_SECRET to a test secret in .env. Proxy HTTPS to the loopback server, including POST /tap. Restart and test successful, declined, interrupted and duplicate callbacks. Confirm KNET and card availability with the merchant account before switching to live credentials. The server retrieves the charge and checks currency and amount before releasing a paid order. Failed or abandoned payments may remain pending and require reconciliation. Review authentication, logging, privacy, backup recovery and abuse controls before deployment.

## Browser tests

After a production build, run `pnpm test` with Microsoft Edge installed. The two suites start Next.js on port 3148 with an in-memory database and disabled online payments. They cover checkout, bookings, admin actions, reviews, the catalogue, filters and mobile interactions. Screenshots are ignored by Git.
