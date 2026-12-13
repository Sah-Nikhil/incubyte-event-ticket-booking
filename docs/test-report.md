# Turnstile test report

Local run on 13 December 2026, Windows, Node.js 24.14.1, Bun 1.4.5, PostgreSQL 17.12. The run used separate databases for integration and browser tests. No live email or hosted database credentials were required.

| Check | Result | What ran |
| --- | --- | --- |
| API | 24 passed | Vitest and Supertest against PostgreSQL |
| React | 21 passed | React Testing Library and Vitest |
| Desktop browser | 3 passed | Playwright with Chromium at 1440 × 900 |
| Mobile browser | 3 passed | Playwright with Chromium and Pixel 5 emulation |
| Type checking | Passed | API, client and shared schemas |
| Lint | Passed | ESLint on the applications, packages and browser tests |
| Production build | Passed | React Router SPA build, API TypeScript check and API bundle |

## Coverage

`bun run coverage` measured these figures with Vitest's V8 provider. API coverage excludes the command-line entry scripts for the server, migrations and seed. React coverage excludes test files.

| Package | Statements | Branches | Functions | Lines |
| --- | --- | --- | --- | --- |
| API | 88.1% (258/293) | 72.9% (124/170) | 94.0% (47/50) | 89.9% (232/258) |
| React | 89.8% (264/294) | 82.6% (266/322) | 86.2% (94/109) | 93.5% (229/245) |

## What the suites cover

Two independent database connections competed for the final seat. One booking succeeded. The other received an inventory error. Tests also covered repeated cancellation, owner checks, price changes, resuming a session after reload, the booking and cancellation cutoffs, and verification link expiry and reuse. An addition that exceeds the database capacity limit returns a validation error without changing inventory. The seeded sold-out event is filled by confirmed bookings, and seeding twice does not book it again. The admin form shows event codes in uppercase without spaces as they are typed.

Each browser project exercised three journeys. A user registered, signed out and signed back in. An organizer published an event and a second user booked and cancelled two tickets. A visitor flipped the public pass, registered, opened the catalogue and received a ticket after booking.

Follow the [README](../README.md#run-checks) to repeat the run. Browser screenshots are in [docs/screenshots](screenshots/). [GitHub Actions](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/actions) repeats the checks on a clean Linux runner for every push.

## Live deployment smoke test

On 13 December 2026 the [live demo](https://turnstile-incubyte-web.vercel.app) was checked in a browser against the Vercel deployments and the Supabase database.

| Journey | Result |
| --- | --- |
| Guest visits the landing page | Rendered. The `/api` rewrite reached the API. |
| Register, then reload | Signed in straight away in demo mode. The session survived the reload in an HTTP-only cookie. |
| Discover and search | 20 events listed. A lowercase name search returned the matching event. The sold-out event showed a disabled button. |
| Book two tickets, then cancel | Seats went from 80 to 78 and back to 80. The booking showed as cancelled. A second cancel was rejected with 409. |
| Sign out and sign in | Signed-out visitors were sent to the login page. A wrong password showed an error. The right one signed in. |
| Organizer actions | Created an event with a generated `TRN-` code, edited its price, added seats, was refused a duplicate code and deleted it. |
| Narrow screens | No horizontal page scroll at 375, 539 or 1280 pixels wide. |

Direct read-only queries confirmed that all eight migrations had run, that the bookings made in the browser were stored with the right totals and status, and that every event's available seats equal its capacity minus its confirmed tickets. The API connects to the Supabase pooler over TLS 1.3 and verifies the server certificate. The test accounts and the test event were deleted afterwards.
