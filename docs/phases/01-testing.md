# Phase 1 test plan

Track this work in [issue 1](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/1). The tools are agreed. Confirm the public interfaces below before writing tests.

| Proposed interface | What it catches | What it misses |
| --- | --- | --- |
| Express HTTP requests through Supertest and Vitest with isolated PostgreSQL | Authentication, roles, persistence, search, simultaneous requests for the last seat, cancellation and price history | Browser behavior and deployment routing |
| React screens through React Testing Library and Vitest | Accessible controls, form errors, pending requests and disabled actions | Real API behavior and responsive layout |
| Running application through Playwright | Registration, login, admin publishing, discovery, booking and cancellation across the browser and API | Exhaustive input and concurrency cases |

For the last seat, submit two requests as different users. Expect one success and one explicit insufficient-seats error. A server error fails the test. Read availability through the events API and each user's history through My Bookings. Verify zero seats remain and only the successful caller owns a booking for that event. Avoid direct database assertions.

Write one failing test per cycle. Confirm it fails for the intended reason. Make it pass, then review the change and refactor if needed. Keep the original failure and fix visible in Git.
