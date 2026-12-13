# Turnstile implementation plan

## Agreed boundaries

| Workspace | Responsibility | Deployment |
| --- | --- | --- |
| `apps/web` | React Router Framework Mode in SPA mode, Vite, TypeScript, Tailwind, shadcn/ui, TanStack Query and Motion | Vercel web project |
| `apps/api` | Node.js, TypeScript and Express. The auth, events and bookings modules share one process and one PostgreSQL database. | Separate Vercel API project |
| `packages/contracts` | Public request and response schemas in Zod and the TypeScript types inferred from them | Imported by both applications |

The browser calls `/api/*`. Route those requests to Express before the SPA fallback. Only the API receives database credentials and JWT signing secrets. Keep persistence types and private authentication data out of shared contracts. Add each schema when the first feature needs it.

Express handles registration and login, hashes passwords with Argon2id and issues JWTs. Public registration creates regular users. A separate seed command provisions admins. Authorize each protected operation on the server.

Include email verification. Complete and test the required email and password flow before considering Google OAuth. Defer password recovery and MFA.

## Event and booking rules

- Store timestamps in UTC. Display dates and times in IST. Apply the [online cutoffs](docs/adr/0003-online-cutoffs.md) on the server and show both deadlines before purchase, including when a new booking cannot be cancelled.
- Trim event codes and normalize case before checking uniqueness. Reject duplicates on creation and update. Allow an event to keep its existing code.
- Store INR amounts as integer paise. Allow free events. Admins may change the category and current price. Preserve the unit price at booking and the original total for each booking.
- Track capacity and available seats. Adding seats increases both by the same positive integer. Booking reduces availability only. Full cancellation restores availability exactly once. Never allow availability outside zero to capacity.
- Allow multiple independent bookings per user and event. Admins may book as users. Only the owner can cancel a confirmed booking. Support can direct the owner to My Bookings.
- Reject deletion with HTTP 409 while confirmed bookings exist. Otherwise mark the event deleted and hide it from discovery. Preserve past booking records.
- List upcoming events earliest first, including sold-out events. Combine filters with AND. Match partial names and venues without regard to case. Filter by category and inclusive price and calendar date ranges in IST.
- Seed about 20 events across Indian cities relative to the seed date. Include varied categories, prices, limited availability and sold-out examples.

## Design references

Use [Phantom](https://phantom.com/), [Spline](https://spline.design/) and [Merci-Michel](https://www.merci-michel.com/) as references for Turnstile. The proposed direction combines a prominent ticket preview, expressive event titles, compact time and price labels, category filters and a visible result count. Keep the booking action easy to find on small screens.

## Delivery

Follow the [roadmap](ROADMAP.md) and [approved test plan](docs/phases/01-testing.md). Agree on each public contract before splitting client and API work. Assign one owner to shared files. Integrate and verify each completed slice before merging its phase branch without squashing.

## Storage and API

Use `pg`, parameterized SQL and numbered migrations. Run tests against isolated PostgreSQL, including a temporary PostgreSQL service in CI. Keep production credentials out of builds and test jobs.

Use UUID primary keys, snake_case SQL names, camelCase JSON and ISO 8601 UTC timestamps. Accounts hold normalized emails, password hashes, roles and verification state. Events hold schedule, venue, category, artwork URL, description, base price, pricing mode, capacity, availability and deletion state. Each booking links an account and event to a quantity, original price, timestamp and status.

Generate codes like `TRN-7KMP-9XQF` unless an admin supplies one. Accept HTTPS artwork or use the built-in poster. Once confirmed bookings exist, lock the event start and venue. Keep the title, category, description, artwork and price editable.

Optional dynamic pricing uses the occupancy before a booking. Increase the base price by 10% at 50% occupancy, 25% at 75%, and 50% at 90%. Round to whole paise. If the displayed price changes, reject the stale confirmation with 409 and show the revised price before asking again.

Use HTTP-only cookies with origin checks for browser sessions and bearer tokens for API clients. Send verification links through Resend in production. Provide a local delivery adapter for development. Require verification to book in production by default, while allowing discovery after login.

Return 201 for new resources, 204 for deletion and structured errors with a code and message. Use 400 for invalid input, 401 for missing authentication, 403 for denied operations, 404 for unknown resources and 409 for conflicts.

## Presentation and priorities

Use a public landing page and authenticated discovery. Give Turnstile a lavender and ink palette with lime accents. The confirmation ticket should hang from an interactive lanyard inspired by [React Bits](https://reactbits.dev/components/lanyard). Use original art and implementation.

Finish assessment requirements, TDD evidence and chat history first. Prioritize responsive design, CI, concurrency, deployment and verification over optional pricing and ticket effects. Google OAuth comes last.
