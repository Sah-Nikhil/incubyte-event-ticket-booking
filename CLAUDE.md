# Incubyte Event Ticket Booking System

This assessment covers an application where users find events, book tickets and cancel their own bookings. Admins manage events and add seats. The application is called Turnstile. The API, browser client and shared contracts live in a Bun workspace.

## Stack

- Use a Bun workspace with `apps/api`, `apps/web` and `packages/contracts`.
- Build the REST API in `apps/api` as a modular monolith with Node.js, TypeScript and Express. Use Supabase only to host PostgreSQL. Use pg with parameterized SQL and versioned migrations.
- Implement authentication in the API. Hash passwords with Argon2id and issue JSON Web Tokens (JWTs).
- Create admin accounts only through the seed script. Public registration creates regular users.
- Build a responsive React single-page application in `apps/web` with TypeScript, HTML5, CSS3 and Tailwind. Use React Router Framework Mode with Vite and disable server-side rendering.
- Keep `packages/contracts` limited to public API schemas shared by both apps. Define them in Zod and infer their TypeScript types.
- Deploy the web app and API as separate Vercel projects.
- The approved web libraries are shadcn/ui, React Router, TanStack Query and Motion.
- Run unit and integration tests with Vitest. Test the API over HTTP with Supertest against a real, isolated PostgreSQL database. Test screens and components with React Testing Library. Run Playwright end-to-end tests against the running application.
- Use Bun as the package manager. Use `bun install`, `bun add`, `bun run` and `bunx`. Translate `npx` examples to `bunx`.
- Use the agreed decisions in IMPLEMENTATION_PLAN.md. Record subsequent design changes through `grill-with-docs`.
- Target continuous integration, deployment, accessibility checks and tests for concurrent booking requests.

## Commands

Use Windows 11 PowerShell and Windows paths. Run commands from the workspace root. See README.md for the three separate PostgreSQL connections.

- Install with `bun install --frozen-lockfile`. Set up the database with `bun run migrate` and `bun run seed`. Start both apps with `bun run dev`.
- Run `bun run typecheck`, `bun run lint`, `bun run test`, `bun run build` and `bun run e2e`. Browser tests use the built client.

- Run typecheck and lint before reporting completion. Both must pass.
- Run the relevant tests for every behavior change and the full suite for major changes.
- For UI changes, launch the application and manually verify rendering and interactions in a browser on narrow and wide screens.
- Stop development servers and background processes after verification or tell the user what is running and how to stop it.

## Structure

- `Event Ticket Booking System Incubyte Assessment.pdf` is the original brief.
- `docs/phases/README.md` tracks assessment requirements and submission evidence. Its groups do not prescribe implementation order.
- `prompts/` holds original AI conversation exports for submission.

## Conventions

- Write original code in a fresh repository created after receiving the assessment. Never reuse a previous kata.
- Use the installed `tdd` skill for each behavior. Confirm the behavior and the public interface with the user before writing tests. Test through that interface.
- Write one failing test and confirm it fails for the expected reason. Make the smallest change that passes it. Review the change and refactor while the tests stay green. Repeat for the next behavior.
- Use short-lived branches for each phase. Preserve the TDD sequence in frequent, descriptive commits, especially for backend logic. Merge without squashing.
- Work on independent slices in parallel. Agree on shared interfaces first, assign each file to one owner and designate one person or agent to integrate the changes.
- You may inspect and stage changes and make local TDD commits. Get separate approval before pushing. Keep the GitHub repository private until submission and preserve the full history.
- Ask before deleting files or folders, dropping tables or running destructive commands. Never overwrite an existing `.env*` file or commit secrets.
- Keep updates terse and use full sentences. Explain non-obvious code and tradeoffs in plain language. Give one recommendation and a brief reason when a choice matters.
- Use `grilling` and `domain-modeling` together for `grill-with-docs`. Ask all independent questions in each round, recommend an answer for each and wait for confirmation before implementing the design. Use `unslop` for writing and `homonid` for concise communication.
- Link phase plans to GitHub issues when useful. Keep `AGENTS.md` and `CLAUDE.md` identical.

### AI evidence

- Preserve every assessment conversation, including planning and delegated sessions. Keep original exports in `prompts/` or provide public share links with authorization. If a tool cannot save or export history, paste the complete conversation and name the tool. Never summarize or convert exports. Only redact credentials, personal information and local paths. Review for sensitive information before sharing.
- For every AI-assisted commit, explain the assistance, including setup, tests, debugging or boilerplate as applicable. End the message with two blank lines followed by a `Co-authored-by:` line that names the tool and uses its GitHub app address: `Codex <199175422+chatgpt-codex-connector[bot]@users.noreply.github.com>` or `Claude Code <209825114+claude[bot]@users.noreply.github.com>`. Never use the brief's `AI@users.noreply.github.com`, which links to an unrelated person's account. See `docs/adr/0004-coauthor-trailers.md`.
- Include a `My AI Usage` section in the submission README. Name each tool, describe specific uses and explain the impact on the workflow.

## Docs and context

Record durable decisions in the repository during the session that settles them. Save cross-project preferences and key decisions in the memory directory.

- `CONTEXT.md` points to `GLOSSARY.md`, the single source for domain terms and synonyms to avoid. Use those terms consistently.
- `ROADMAP.md` tracks phases and exit criteria. Tick items only when verified.
- Once architecture and schema are settled, maintain them in `IMPLEMENTATION_PLAN.md`. Amend it when decisions change.
- Record settled tradeoffs in numbered ADRs under `docs/adr/`. Flag gaps before revisiting decisions.
- Put one standalone, executable plan per version in `docs/plans/` when implementation planning begins.

## Gotchas

- Protect event listing and search along with all other event and booking routes.
- Verify persistence across a restart. An in-memory database alone fails the assessment.
- Preserve the original booking total after price changes. A successful cancellation restores seats exactly once.

## Orchestration startup

At session startup, load and apply the installed global `orchestration` skill before task work. Resolve it through the runtime catalog or supported user skill directories without hardcoding an account path. Keep the policy active throughout the session. Activation alone does not require delegation or change runtime model settings.

Send delegation prompts in Homonid ultra. Every subagent invokes Homonid max. Discover the `homonid` skill through the runtime catalog. If unavailable, use the orchestration skill's embedded rules. Preserve exact requirements, paths, commands, and verification evidence. Keep parent replies terse with full sentences. Code, PRs, comments, and documentation retain normal language. Follow the skill's clarity exceptions and applicable higher-priority instructions.

## Project model routing

These rules override all conflicting model, effort, and fallback instructions in the orchestration skill for this project. Keep its delegation, ownership, and independent review requirements.

- Use GPT-6.3 Astra for all work, including planning, coding, testing, research, and independent review. Use medium effort for routine tasks and high effort for complex tasks. Apply this to the parent and all subagents.
- Never use Claude Opus 5.5 for coding, even as a fallback.
- For menial work only, such as collecting logs or listing files, you may use Claude Haiku 5.5 or the latest available GPT Terra version among 6.2 and 6.1. Keep decisions, coding, and review on Astra.
