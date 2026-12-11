# AuditFlow Frontend — Engineering Rules (`frontend/AGENTS.md`)

## 1. Stack & Styling
- **Stack:** Vite + React 19 + TypeScript (`strict: true`) + **Tailwind CSS v4** (`@tailwindcss/vite`, `@import "tailwindcss";`) + **Lucide React** (`lucide-react`).
- **NO legacy Tailwind config:** Do not add `tailwind.config.js` or `postcss.config.js`; customize design tokens using Tailwind v4 `@theme` blocks inside `src/index.css`.
- **UI Language:** All user-facing labels, statuses, alerts, and table headers in **Spanish**. All code identifiers, types, file names, and comments in **English**.

## 2. Screaming Architecture
- `src/app/` — Data Router (`createBrowserRouter` with `RouteObject[]` using `path`/`element`/`children` + `RouterProvider`), `QueryProvider`, `AuthContext` (session/roles/static UI prefs only).
- `src/shared/` — Configured Axios `httpClient`, `PageResponse<T>`, `ProblemDetail`, reusable Tailwind v4 + Lucide primitives.
- `src/modules/<feature>/` — Domain-sliced modules: `auth`, `uploads`, `reconciliation`, `audit`. Each module owns its `api/`, `hooks/`, `components/`, `pages/`, and `types.ts`.
- Avoid cross-module deep imports; share primitives via `src/shared/`.

## 3. State Management (Strict Separation)
- **Context API is FORBIDDEN for server state.** Use `AuthContext` exclusively for authenticated user/roles, JWT token handling, and static UI preferences.
- **TanStack Query + Axios are MANDATORY** for every API read and mutation. Never call raw `fetch` or bypass `httpClient` (which injects `Authorization: Bearer <token>` and handles `401/403` centrally).

## 4. Tables, Precision & Pessimistic UI
- **Server-Side Pagination:** All financial listings (`uploads`, `reconciliation`, `audit`) must use `@tanstack/react-table` with `manualPagination: true`, `manualSorting: true`, and backend `PageResponse<T>`. Never load unbounded financial datasets into browser memory.
- **Pessimistic UI (Critical):** Never apply optimistic updates (`onMutate` cache mutations) to financial state transitions (`DETECTED -> IN_REVIEW -> RECONCILED | OBSERVED -> CLOSED`) or batch uploads. Disable action controls while `isPending`, wait for HTTP `200/201` from the backend, and then call `queryClient.invalidateQueries(...)`.
- **Money & Dates:** Render exact monetary strings/numbers formatted via `Intl.NumberFormat('es-AR', ...)`; never perform financial arithmetic in JS floats. Convert UTC ISO timestamps from API to `America/Argentina/Buenos_Aires` only at render time.
