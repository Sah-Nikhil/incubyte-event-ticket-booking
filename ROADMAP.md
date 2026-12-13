# Event ticket booking roadmap

Use the [assessment checklist](docs/phases/README.md) to verify each requirement. Submit the public GitHub link by 21:00 IST on 13 December 2026. Keep the repository private until the final privacy review. Reserve the last two hours for verification and submission.

## 0. Agree on the submission and design

- [x] Start a fresh local Git repository and map the PDF's 11 routes to the checklist.
- [x] Record the [domain terms](GLOSSARY.md) and project instructions.
- [x] Confirm the submission route, repository visibility, AI history workflow and commit permissions.
- [ ] Agree on the stack, event lifecycle, booking rules, authorization and user journeys. Record decisions before writing application code.

## [Phase 1](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/1) Prove the development workflow

- [ ] Verify the setup on a clean checkout. Document the actual commands for development, tests, type checking and linting.
- [ ] Demonstrate a failing test, a passing implementation and a refactor in Git history. Verify the AI attribution and session export.

## [Phase 2](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/2) Register and sign in

- [ ] Register and log in through the UI. Verify persistence after restart and token checks on protected routes.

## [Phase 3](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/3) Publish and find events

- [ ] Exercise admin creation, editing, deletion and seat additions. Reject duplicate codes and unauthorized changes.
- [ ] Show upcoming events and verify all five search criteria against stored data.

## [Phase 4](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/4) Book and cancel

- [ ] Verify quantity limits, seat counts, price history, ownership and time boundaries through the API and UI.
- [ ] Exercise two users competing for the final seat. Confirm only one booking succeeds.

## [Phase 5](https://github.com/Sah-Nikhil/incubyte-event-ticket-booking/issues/5) Verify and submit

- [ ] Check the responsive UI and capture screenshots. Run all checks and save the test report.
- [ ] Verify the README, AI disclosures, original conversation records and commit history against the checklist.
- [ ] Verify the chosen delivery format. Publish and smoke-test the live application. The brief makes deployment optional, so prioritize the submission deadline.
