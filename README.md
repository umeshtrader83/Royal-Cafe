# Churn Kuwait

Use Node.js 24. From this folder run `node --env-file=.env server.mjs` and open http://127.0.0.1:3031. The app uses built-in Node modules. The local .env contains ADMIN_PASSWORD. Keep it private. Choose Sign in → Admin login to use it. On a new installation set a unique password of at least 12 characters. Sign out before switching roles. Refresh the account panel for new activity.

The SQLite database defaults to cafe.db. Keep it on persistent storage and back it up using SQLite backup tools. This is a single-server build. For multiple instances migrate the records and sessions to a shared transactional database and replace process-local throttling with shared rate limits. The dashboard returns the latest 200 records.

## Before accepting orders

Confirm the provisional branding, ingredient and allergen information, pickup address, delivery area, fees, opening hours, and table capacity. The sample allows six one-hour bookings per slot, up to eight guests per table, in Kuwait time. Edit public/menu.mjs for prices in fils. Update server.mjs and public/app.mjs together for delivery and booking rules.

Cash orders are recorded locally. Staff manage delivery manually. No courier dispatch, SMS, account recovery, or automatic refunds are connected.

For Tap, set SITE_URL to the public HTTPS origin without a trailing slash and TAP_SECRET to a test secret in .env. Proxy HTTPS to the loopback server, including POST /tap. Restart and test successful, declined, interrupted and duplicate callbacks. Confirm KNET and card availability with the merchant account before switching to live credentials. The server retrieves the charge and checks currency and amount before releasing a paid order. Failed or abandoned payments may remain pending and require reconciliation. Review authentication, logging, privacy, backup recovery and abuse controls before deployment.

## Browser smoke test

With Playwright and Edge installed run `node test.cjs`. Uses an isolated in-memory database on port 3148 and writes preview.png and mobile.png. Run only with test configuration.

