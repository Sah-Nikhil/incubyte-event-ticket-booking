# Turnstile

Turnstile is a ticket booking app for live events in India. Organizers publish events and manage inventory. Customers search by date, price, venue, category or name, then book tickets and manage their bookings. Prices are in INR. The app shows times in IST.

![Turnstile landing page with a draggable ticket](docs/screenshots/landing-desktop.png)

| Discover events | Confirm a booking |
| --- | --- |
| ![Search and category filters](docs/screenshots/events-mobile.png) | ![Interactive admission pass](docs/screenshots/pass-mobile.png) |

See the [test report](docs/test-report.md) for the verification results.

## Live demo

Open [turnstile-incubyte-web.vercel.app](https://turnstile-incubyte-web.vercel.app). The React app and the Express API run as separate Vercel projects, and the data lives in Supabase PostgreSQL.

- Register a customer account with any email address. The demo does not send email, so new accounts can book straight away.
- Sign in as the organizer to manage events. Email: `organizer@turnstile.test`. Password: `Harbour-Monsoon-8856!`
- Or sign in as the demo customer, who already has a booking. Email: `customer@turnstile.test`. Password: `Tram-Tram-3002!`

[LOGINS.md](LOGINS.md) lists every demo and test account, where each one is set up and which pages and API routes it can use.

These credentials only unlock the demo. Please don't change the seeded events in ways that would confuse other reviewers.

## Run locally

Install Node.js 24, Bun 1.4.5 and PostgreSQL 17 with its client tools. Use a PostgreSQL role that can create databases, or ask your database administrator to provision three empty databases owned by your application role. No Supabase account is required for local development.

Run these commands at the repository root in PowerShell. Substitute your PostgreSQL role for `postgres` if needed.

```powershell
bun install --frozen-lockfile
createdb -U postgres turnstile
createdb -U postgres turnstile_test
createdb -U postgres turnstile_e2e
if (!(Test-Path apps/api/.env)) { Copy-Item apps/api/.env.example apps/api/.env }
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Edit `apps/api/.env`. Paste the random value into `JWT_SECRET`. Set a separate admin password of 8 to 128 characters. Set each connection string to the corresponding database using the correct local username, password, host and port. Keep the test names ending in `_test` and `_e2e`. Never use a production connection for tests.

```powershell
bun run migrate
bun run seed
bun run dev
```

Open [Turnstile](http://localhost:5173). The web dev server forwards `/api` requests to Express on port 4000. To start the processes separately, use `bun run --cwd apps/api dev` and `bun run --cwd apps/web dev` in separate terminals. Stop each with Ctrl+C.

The seed command creates a verified admin and 20 example events. Sign in with the admin credentials you configured, or register a new customer. The API prints the verification link locally when there is no email provider. Open it in a browser. To require verification before local booking, set `REQUIRE_EMAIL_VERIFICATION=true` and restart the API.

## Run checks

```powershell
bun run typecheck
bun run lint
bun run test
bun run coverage
bun run build
bunx playwright install chromium --only-shell
bun run e2e
```

`bun run coverage` repeats the unit and integration tests and prints statement, branch, function and line coverage for the API and the React app. The API suite applies migrations to an isolated schema on the test database. Browser tests run the built client on port 4173 and a separate API on port 4101. They create accounts and events in the browser test database. Run the build again after frontend changes. Open the last browser report with `bunx playwright show-report`.

## Booking rules

- The customer must book a positive whole number of available tickets. Each booking keeps its original total even if the organizer changes the price.
- Only the customer who placed a booking can cancel it. Cancellation returns every ticket in that booking once.
- For an event at 7 PM, cancellation closes at 6 PM and online booking closes at 6:30 PM. A ticket purchased in that final half hour cannot be cancelled. These [product deadlines](docs/adr/0003-online-cutoffs.md) are stricter than the assessment's event-start limit.
- Optional dynamic pricing raises the base price by 10%, 25% and 50% at 50%, 75% and 90% occupancy respectively. A changed quote requires confirmation again. Turnstile records totals without processing payments.

## Architecture

The [implementation plan](IMPLEMENTATION_PLAN.md) explains the separate React client and Express API, their shared Zod contracts and the PostgreSQL transaction boundaries. See the [roadmap](ROADMAP.md), [test plan](docs/phases/01-testing.md) and [glossary](GLOSSARY.md) for the assessment criteria and terminology.

### Deployment

Create two Vercel projects with roots `apps/api` and `apps/web`. Allow each build to include workspace files outside its root. Use Node.js 24. Set the web project's `API_URL` to the HTTPS origin of the API deployment. Its rewrite forwards `/api/*` and falls back to the SPA for page URLs. The Vercel CLI evaluates `apps/web/vercel.ts` on your machine, so set `API_URL` in your shell too when you deploy from the CLI.

The API's build step bundles `src/runtime.ts` and the shared contracts into `dist/runtime.js`, because Node cannot run the source's `.ts` import paths on Vercel. `apps/api/index.ts` is the Vercel entry point. It imports `express`, which is how Vercel recognizes an Express entry file, and serves the bundled API.

Vercel's default Bun 1.3.14 could not read the workspace lockfile. Use this install command in both projects. The guard avoids installing twice when Vercel compiles the web configuration.

```sh
cd ../.. && (test -x node_modules/.bin/eslint || bunx --package bun@1.4.5 bun install --frozen-lockfile)
```

Set `WEB_ORIGIN` on the API to the exact HTTPS origin of the web project. Set a fresh `JWT_SECRET`, a Resend API key in `RESEND_API_KEY`, a verified sender in `EMAIL_FROM` and a Supabase transaction pooler URL in `DATABASE_URL`. Keep all four on the server. Set `DATABASE_CA` to the PEM contents of the [Supabase root certificate](https://supabase.com/docs/guides/platform/ssl-enforcement) for TLS verification. Run migrations against the same database using a direct or session connection before routing traffic. Use the seed command with private admin credentials for a demo deployment. It also creates example events.

The live demo runs without an email provider. It sets `TURNSTILE_DEMO=true` on the API, which turns off verification emails and lets new accounts book without verifying. Leave that variable out and set `RESEND_API_KEY` and `EMAIL_FROM` to require verified email in production.

## My AI Usage

I used OpenAI Codex through T3 Code to work through the brief, compare database options and turn decisions into tests. I chose PostgreSQL, the two booking deadlines and the ticket design direction. Codex agents worked on the API, React screens and ticket interaction in parallel. Codex also wrote tests, ran the application and helped diagnose integration failures.

Parallel work made it possible to build the UI while the API was still changing. It also created a risk that the UI and API would disagree about fields, prices or errors. Shared schemas reduced that risk. A browser test against the real API caught gaps that component tests with mocked responses could not detect.

When Codex reached its usage limit near the end, I used Claude Code (Claude Opus 5.5) through T3 Code to finish the hosting work. It read the Vercel logs and found why the deployed API crashed: Node could not load the source's `.ts` imports, and Vercel was not picking up our entry file. It bundled the API, deployed both projects and tested sign-up, search, booking, cancellation and every admin action on the live site in a browser. It also checked the stored rows in Supabase directly. It then followed the same test-first steps for two small fixes: event codes now show in one uppercase format as you type, and the sold-out sample event is filled by real bookings. It also added the coverage report. Working through the live deployment found problems that the local test suite could not, because they only happened on Vercel.

The [conversation records](prompts/) accompany the commit history. The design references were [Phantom](https://phantom.com/), [Spline](https://spline.design/), [Merci-Michel](https://www.merci-michel.com/) and [React Bits Lanyard](https://reactbits.dev/components/lanyard). The pass uses original SVG artwork and spring motion. Its barcode is decorative.
