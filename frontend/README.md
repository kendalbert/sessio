# Sessio - Frontend

The Sessio frontend is built with [Vite](https://vitejs.dev/), [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [TanStack Query](https://tanstack.com/query), [TanStack Router](https://tanstack.com/router), [Tailwind CSS](https://tailwindcss.com/), and a small set of shadcn/ui primitives.

## Requirements

- [Bun](https://bun.sh/)

## Quick Start

From the project root, install dependencies and start the Vite development server:

```bash
bun install
bun run dev
```

Then open <http://localhost:5173/>. See [../development.md](../development.md) for the complete local setup.

To serve the frontend with FastAPI, run `bun run build` from the `frontend` directory and open <http://localhost:8000>.

## Routes

- `/` redirects to `/app` when authenticated, otherwise to `/welcome`.
- `/welcome`, `/login`, `/signup`, `/recover-password`, and `/reset-password` handle unauthenticated flows.
- `/app` hosts the authenticated Sessio application.

## Code Structure

- `frontend/src/routes` - Thin TanStack Router route files (guards, search params, and page bindings).
- `frontend/src/pages` - Route-level page components.
- `frontend/src/components` - Reusable application components and UI primitives.
- `frontend/src/hooks` - Data and state hooks.
- `frontend/src/lib` - Shared frontend utilities.
- `frontend/src/client` - Generated OpenAPI client.
- `frontend/public` - Static assets.

## Generate Client

From the project root, run:

```bash
bash ./scripts/generate-client.sh
```

Regenerate the client whenever backend changes affect the OpenAPI schema.

## End-to-End Testing with Playwright

With the Docker Compose stack running:

```bash
bunx playwright test
```

Use `bunx playwright test --ui` for interactive mode, or `docker compose down -v` to clean up test data.
