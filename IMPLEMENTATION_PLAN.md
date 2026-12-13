# Event ticket booking implementation plan

## Agreed boundaries

| Workspace | Responsibility | Deployment |
| --- | --- | --- |
| `apps/web` | React Router Framework Mode in SPA mode, Vite, TypeScript, Tailwind, shadcn/ui, TanStack Query and Motion | Vercel web project |
| `apps/api` | Node.js, TypeScript and Express. The auth, events and bookings modules share one process and one PostgreSQL database. | Separate Vercel API project |
| `packages/contracts` | Public request and response schemas in Zod and the TypeScript types inferred from them | Imported by both applications |

The browser calls `/api/*`. Route those requests to Express before the SPA fallback. Only the API receives database credentials and JWT signing secrets. Keep persistence types and private authentication data out of shared contracts. Add each schema when the first feature needs it.

Express handles registration and login, hashes passwords with Argon2id and issues JWTs. Public registration creates regular users. A separate seed command provisions admins. Authorize each protected operation on the server.

## Delivery

Follow the [roadmap](ROADMAP.md) and [approved test plan](docs/phases/01-testing.md). Agree on each public contract before splitting client and API work. Assign one owner to shared files. Integrate and verify each completed slice before merging its phase branch without squashing.

## Open decisions

Confirm database access, the schema, session handling, event lifecycle, search boundaries, booking transactions and visual direction before scaffolding.
