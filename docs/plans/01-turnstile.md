# Turnstile delivery plan

Work through the [phase issues](../../ROADMAP.md) with the [HTTP, screen and browser tests](../phases/01-testing.md). Use one short-lived branch per phase and preserve red and green commits. Independent contributors may work ahead on unrelated files.

1. Configure Bun workspaces, CI, typed public schemas, lint and isolated PostgreSQL. Verify a clean install with the lockfile.
2. Run migrations. Test registration, duplicates, session restoration, token rejection, logout and single-use verification links. Seed the admin and test privilege boundaries.
3. Test event publication, normalized unique codes, combined filters, seat additions and permitted updates. Exclude deleted records and preserve upcoming sold-out events.
4. Exercise price snapshots, conflicting confirmations, seat contention and full owner cancellation through HTTP. Test the two deadlines with a controlled clock. Run a browser journey that books and cancels.
5. Run typecheck, lint, all suites and the production build. Verify browser layouts at narrow and wide widths. Save the results and screenshots. Review every conversation export for permitted redactions before publication.

Keep the API and web deployments separate. Smoke-test the web URL, cookie flow, protected paths and database persistence after deployment. Preserve local run instructions even when a live URL is available.
