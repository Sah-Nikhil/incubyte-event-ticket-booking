# Assessment checklist

The page references follow Incubyte's Event Ticket Booking System kata. Each checkbox describes evidence to collect. The groups below organize the review. They do not fix the implementation order.

## Before the first commit, pages 2 to 4

- [x] Start a fresh repository after receiving the assessment. Check the first commit date. Reusing an earlier kata disqualifies the submission. Write original code.
- [x] Preserve every assessment conversation, including planning and delegated sessions. Put original exports in `prompts/` at the repository root or provide public share links. If a tool cannot save or export history, paste the complete conversation and name the tool. Never summarize, convert or edit exports. Only credentials, personal information and local paths may be redacted. Check for sensitive data before sharing.
- [x] For every AI-assisted commit, describe the assistance accurately. End the commit message with two blank lines followed by `Co-authored-by: AI Tool Name <AI@users.noreply.github.com>`. Substitute the tool name. Include assistance with setup, tests, debugging and boilerplate. Turnstile uses each tool's own GitHub app address instead, because the template address links to an unrelated person's account. See ADR 0004.
- [ ] Write a failing test before each behavior. Confirm why it fails, implement the smallest fix, then refactor with passing tests. Preserve the sequence in frequent, descriptive commits, especially for backend logic. Keep the history through submission.
- [ ] Aim for high coverage with meaningful cases. Review names, comments, responsibilities and dependencies against SOLID. The brief specifies no coverage percentage.

## Access and persistence, page 1

- [x] Build a REST API with Node.js and TypeScript using Express or NestJS, Python using Django or FastAPI, or Ruby on Rails. Persist data in a database. Verify it survives a restart. An in-memory database alone fails the requirement.
- [x] Register through `POST /api/auth/register` and log in through `POST /api/auth/login`. Use token authentication. JWT is an example.
- [x] Protect every event and booking route below, including list and search. Test missing and invalid tokens. Verify ordinary users cannot perform admin actions.

## Events, pages 1 and 2

- [x] Admins create with `POST /api/events`, update with `PUT /api/events/:id` and delete with `DELETE /api/events/:id`.
- [x] Store a unique ID, unique event code, name, venue, category, date and time, ticket price and seats available. Reject duplicate codes on creation and update with a clear error. Test an edit that keeps the event's own code.
- [x] List all upcoming events with `GET /api/events`. Search with `GET /api/events/search`. Exercise name, venue, category, date range and price range separately.
- [x] Admins add seats through `POST /api/events/:id/add-seats` with a body such as `{"seats": 50}`. Verify the increase.

## Bookings, pages 1 and 2

- [x] Call `POST /api/events/:id/book` with a body such as `{"tickets": 2}`. Decrease availability by the exact quantity. Test one ticket and the last available seats.
- [x] Reject past events and invalid quantities with clear errors. Check zero, negative, fractional and excess quantities. Verify rejected requests leave availability unchanged.
- [x] Store the user, event, quantity, total price, booking timestamp and status. Multiply the ticket price at booking by the quantity. Verify later price changes leave the original total intact.
- [x] Return only the caller's bookings through `GET /api/bookings/me`. Check two users and both confirmed and cancelled records.
- [x] Call `POST /api/bookings/:id/cancel` as the owner before the event starts. Mark the booking cancelled and restore its seats once. Reject another user, cancellation at or after the start and repeat cancellation. Check the seat count after each attempt.

## React application, page 2

- [x] Build a responsive single-page application with React, HTML5, CSS3 and Tailwind. Check the layout and interactions on narrow and wide screens.
- [x] Provide registration and login forms, an upcoming events dashboard, search and filters.
- [x] Let users select a quantity and book each event. Disable Book for sold-out events and events that have started.
- [x] Show the user's bookings on My Bookings. Offer Cancel only for eligible bookings.
- [x] Give admins forms to create, edit and delete events and add seats. Verify ordinary users cannot access these controls.

## Submission, pages 3 and 4

- [x] Explain the project in the README. Verify local setup and run instructions for both applications on a clean checkout. Include screenshots of the finished application in use.
- [x] Write the exact heading `My AI Usage` in the README. Identify each tool, describe specific uses and reflect on the impact on your workflow. Prepare to explain these decisions in the interview.
- [x] Include a test report with actual suite results. Check the history, AI trailers and complete conversation records.
- [ ] Submit a public GitHub repository link or a Git bundle. For a bundle, commit all intended files, then run `git bundle create <your-full-name>.bundle --all` and `git bundle verify <your-full-name>.bundle` at the root with your name substituted. Confirm verification succeeds. The PDF supplies only an upload placeholder.
- [x] Optionally include a live deployment link for extra credit.
