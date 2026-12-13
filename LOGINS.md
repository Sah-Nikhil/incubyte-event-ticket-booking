# Logins

Every account Turnstile uses, where it comes from and which routes it works on. All of these are demo or test accounts. None of them protect real data.

## Live demo

Site: [turnstile-incubyte-web.vercel.app](https://turnstile-incubyte-web.vercel.app). API: `https://turnstile-incubyte-api.vercel.app`. Data: Supabase PostgreSQL.

| Role | Email | Password | Set up by |
| --- | --- | --- | --- |
| Admin (organizer) | `organizer@turnstile.test` | `Harbour-Monsoon-8856!` | `bun run seed` with `ADMIN_EMAIL` and `ADMIN_PASSWORD`. See `provision()` in [`apps/api/src/provision.ts`](apps/api/src/provision.ts), called by [`apps/api/src/seed.ts`](apps/api/src/seed.ts). |
| Customer | `customer@turnstile.test` | `Tram-Tram-3002!` | Registered through `POST /api/auth/register`, like any visitor. It has one booking for Strings of the Desert, so My Bookings is not empty. |
| Seeded audience | `audience@turnstile.test` | None | `seedEvents()` in [`apps/api/src/provision.ts`](apps/api/src/provision.ts). Its password is random and never stored, so nobody can sign in. It only holds the bookings that sell out Monsoon League Final. |

You can also register your own customer at `/register`. The demo sends no email, so new accounts can book straight away.

Admins can do everything a customer can, plus manage events. Admin accounts cannot be created through registration. Registration always creates a regular user.

## Routes

| Web page | Who can open it |
| --- | --- |
| `/` | Everyone. The public landing page. |
| `/register`, `/login` | Signed-out visitors |
| `/events` | Signed-in users. Lists, searches and books events. |
| `/bookings` | Signed-in users. Shows and cancels the user's own bookings. |
| `/admin` | Admins only. Creates, edits and deletes events and adds seats. |
| `/verify?token=…` | Anyone with a verification link. Not used in the demo. |

| API endpoint | Access |
| --- | --- |
| `POST /api/auth/register`, `POST /api/auth/login` | Public. Login returns a JWT and also sets it in an HTTP-only cookie. |
| `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/auth/resend` | Signed in |
| `GET /api/auth/verify?token=…` | Public |
| `GET /api/events`, `GET /api/events/search`, `POST /api/events/:id/book` | Signed in |
| `GET /api/bookings/me`, `POST /api/bookings/:id/cancel` | Signed in. Cancel only works on the caller's own bookings. |
| `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats` | Admins only |

To call the API directly, log in and send the returned token as `Authorization: Bearer <token>`.

## Local development

| Role | Email | Password | Set up by |
| --- | --- | --- | --- |
| Admin | `ADMIN_EMAIL` in `apps/api/.env` (the example file uses `organizer@example.test`) | The `ADMIN_PASSWORD` you choose in `apps/api/.env` | `bun run seed` |
| Seeded audience | `audience@turnstile.test` | None | `bun run seed` |
| Customers | Any | Any password of 8 to 128 characters | Register at `http://localhost:5173/register` |

## Automated tests

These accounts exist only in the isolated test databases while the tests run.

| Suite | Accounts | Where they are defined |
| --- | --- | --- |
| Browser tests (`bun run e2e`) | Admin `organizer@example.test` / `Demo-only-473!`. Customers get a random `…@example.test` address with the password `Windmill@483`. | The admin is seeded from the `webServer` settings in [`playwright.config.ts`](playwright.config.ts). Customers register in [`e2e/`](e2e/). |
| API tests (`bun run test`) | Customers such as `asha@example.com` / `BrightWind123!`, and an admin `admin@example.com` provisioned with the same password | [`apps/api/test/api.test.ts`](apps/api/test/api.test.ts) |
