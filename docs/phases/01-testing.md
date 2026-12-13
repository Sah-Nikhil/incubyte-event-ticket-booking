# Phase 1 test plan

Track this work in [issue 1](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/1). The three interfaces below are approved. Agree on the behavior for each slice before writing its first test.

| Approved interface | What it catches | What it misses |
| --- | --- | --- |
| Express HTTP requests through Supertest and Vitest with isolated PostgreSQL | Authentication, roles, persistence, search, simultaneous requests for the last seat, cancellation and price history | Browser behavior and deployment routing |
| React screens through React Testing Library and Vitest | Accessible controls, form errors, pending requests and disabled actions | Real API behavior and responsive layout |
| Running application through Playwright | Registration, login, admin publishing, discovery, booking and cancellation across the browser and API | Exhaustive input and concurrency cases |

## Database evidence

Apply the production migrations to an isolated PostgreSQL test database. Use a dedicated test connection and fail setup if it is missing or points at development or production. Exercise the real Express handlers and database driver. Assert outcomes through HTTP.

1. Create an event and book tickets. Restart the API against the same test database. Log in again and read the booking and remaining seats.
2. Submit two requests for the last seat as different users over independent connections. Expect one success and one explicit insufficient-seats error. A server error fails the test. Read availability through the events API and each user's history through My Bookings. Verify zero seats remain and only the successful caller owns a booking for that event.
3. Cancel the same booking twice. Verify one cancellation succeeds and the seats return exactly once.
4. For a 19:00 IST event, verify owner cancellation at 17:59:59 and rejection at 18:00. Verify booking at 18:29:59 and rejection at 18:30. Use separate fixtures and a controlled clock. Check that a rejected request leaves availability unchanged.
5. Attempt cancellation as a different user with admin privileges. Verify the booking and inventory remain unchanged.

## Browser evidence

Run Playwright against the built client and real API with isolated test data. Inspect desktop and mobile layouts manually. Check keyboard focus, clipping, error readability and the sold-out state. Save representative screenshots for the README.

Write one failing test per cycle. Confirm it fails for the intended reason. Make it pass, then review the change and refactor if needed. Keep the original failure and fix visible in Git.
