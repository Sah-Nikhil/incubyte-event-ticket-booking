# Turnstile test report

Local run on 13 December 2026, Windows, Node.js 24.14.1, Bun 1.4.5, PostgreSQL 17.12. The run used separate databases for integration and browser tests. No live email or hosted database credentials were required.

| Check | Result | What ran |
| --- | --- | --- |
| API | 22 passed | Vitest and Supertest against PostgreSQL |
| React | 19 passed | React Testing Library and Vitest |
| Desktop browser | 3 passed | Playwright with Chromium at 1440 × 900 |
| Mobile browser | 3 passed | Playwright with Chromium and Pixel 5 emulation |
| Type checking | Passed | API, client and shared schemas |
| Lint | Passed | ESLint on the applications, packages and browser tests |
| Production build | Passed | React Router SPA build and API TypeScript check |

Two independent database connections competed for the final seat. One booking succeeded. The other received an inventory error. Tests also covered repeated cancellation, owner checks, price changes, resuming a session after reload, the booking and cancellation cutoffs, and verification link expiry and reuse. An addition that exceeds the database capacity limit returns a validation error without changing inventory.

Each browser project exercised three journeys. A user registered, signed out and signed back in. An organizer published an event and a second user booked and cancelled two tickets. A visitor flipped the public pass, registered, opened the catalogue and received a ticket after booking.

Follow the [README](../README.md#run-checks) to repeat the run. Browser screenshots are in [docs/screenshots](screenshots/). [GitHub Actions](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/actions/runs/49101693778) repeated the checks on a clean Linux runner.

The hosting smoke test applied eight migrations and seeded 20 events in a separate Supabase schema. The local Express API authenticated the organizer and returned all 20 events through the transaction pooler with TLS certificate verification enabled. Live Resend delivery and the deployed Vercel projects require a separate smoke test.
