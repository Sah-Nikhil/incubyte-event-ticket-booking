# Event ticket booking roadmap

Use the [assessment checklist](docs/phases/README.md) to verify each requirement. Submit the public GitHub link by 21:00 IST on 13 December 2026. Keep the repository private until the final privacy review. Reserve the last two hours for verification and submission.

## 0. Agree on the submission and design

- [x] Start a fresh local Git repository and map the PDF's 11 routes to the checklist.
- [x] Record the [domain terms](GLOSSARY.md) and project instructions.
- [x] Confirm the submission route, repository visibility, AI history workflow and commit permissions.
- [x] Agree on the stack, event lifecycle, booking rules, authorization and user journeys. Record decisions before writing application code.

## How we deliver each phase

Use a short-lived branch per phase and preserve the individual commits when merging. Build one observable behavior at a time. Agree on the public interface before the first test. Verify the failure, implement the smallest passing change, then review and refactor while tests pass.

Independent work can run in parallel once the interfaces are agreed. Give each contributor separate files and one person responsibility for integration. Run the combined checks after integration.

## [Phase 1](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/1) Prove the development workflow

- [x] Confirm the [test interfaces](docs/phases/01-testing.md).
- [x] Configure isolated [PostgreSQL](docs/adr/0002-postgresql.md) for integration tests.
- [x] Verify the setup on a clean checkout. Document the actual commands for development, tests, type checking and linting.
- [ ] Demonstrate a failing test, a passing implementation and a refactor in Git history. Verify the AI attribution and session export.

## [Phase 2](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/2) Register and sign in

- [x] Register and log in through the UI. Verify persistence after restart and token checks on protected routes.
- [x] Verify email ownership. Test invalid, expired and reused verification links. Consider Google OAuth only after required functionality passes.
- [x] Seed an admin through a separate command. Verify public registration cannot grant admin privileges.

## [Phase 3](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/3) Publish and find events

- [x] Exercise admin creation, editing, deletion and seat additions. Reject duplicate codes and unauthorized changes.
- [x] Show upcoming events and verify all five search criteria against stored data.
- [x] Seed about 20 events with dates relative to setup. Include sold-out, scarce and free events.

## [Phase 4](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/4) Book and cancel

- [x] Verify quantity limits, seat counts, price history, ownership and time boundaries through the API and UI.
- [x] Exercise two users competing for the final seat. Confirm only one booking succeeds.
- [x] Verify the 60-minute cancellation cutoff and 30-minute booking cutoff. Warn users before confirming a booking they cannot cancel.

## [Phase 5](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/5) Verify and submit

- [x] Check account access and hosting limits. Deploy the web app and Express API as separate Vercel projects. Verify the web app routes API requests to the correct deployment.
- [x] Check the responsive UI and capture screenshots. Run all checks and save the test report.
- [ ] Verify the README, AI disclosures, original conversation records and commit history against the checklist.
- [ ] Verify the chosen delivery format. Publish and smoke-test the live application. The brief makes deployment optional, so prioritize the submission deadline.
