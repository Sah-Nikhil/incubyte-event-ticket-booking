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

## Open decisions

Confirm database access, session handling, email delivery, event code generation, edits after booking, price automation, API contracts and visual direction before scaffolding.
