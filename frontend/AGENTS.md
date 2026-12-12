# AuditFlow Frontend — Engineering Rules (`frontend/AGENTS.md`)

## 1. Stack & Styling
- **Stack:** Vite + React 19 + TypeScript (`strict: true`) + **Tailwind CSS v4** (`@tailwindcss/vite`, `@import "tailwindcss";`) + **Lucide React** (`lucide-react`).
- **NO legacy Tailwind config:** Do not add `tailwind.config.js` or `postcss.config.js`; customize design tokens using Tailwind v4 `@theme` blocks inside `src/index.css`.
- **UI Language:** All user-facing labels, statuses, alerts, and table headers in **Spanish**. All code identifiers, types, file names, and comments in **English**.

## 2. Screaming Architecture
- `src/app/` — Data Router (`createBrowserRouter` with `RouteObject[]` using `path`/`element`/`children` + `RouterProvider`), `QueryProvider`, `AuthContext` (session/roles/static UI prefs only).
- `src/shared/` — Configured Axios `httpClient`, `PageResponse<T>`, `ProblemDetail`, reusable Tailwind v4 + Lucide primitives.
- `src/modules/<feature>/` — Domain-sliced modules: `auth`, `uploads`, `reconciliation`, `audit`. Every module MUST follow the SOLID internal structure defined in Section 5.
- Avoid cross-module deep imports; share primitives via `src/shared/`.

## 3. State Management (Strict Separation)
- **Context API is FORBIDDEN for server state.** Use `AuthContext` exclusively for authenticated user/roles, JWT token handling, and static UI preferences.
- **TanStack Query + Axios are MANDATORY** for every API read and mutation. Never call raw `fetch` or bypass `httpClient` (which injects `Authorization: Bearer <token>` and handles `401/403` centrally).

## 4. Tables, Precision & Pessimistic UI
- **Server-Side Pagination:** All financial listings (`uploads`, `reconciliation`, `audit`) must use `@tanstack/react-table` with `manualPagination: true`, `manualSorting: true`, and backend `PageResponse<T>`. Never load unbounded financial datasets into browser memory.
- **Pessimistic UI (Critical):** Never apply optimistic updates (`onMutate` cache mutations) to financial state transitions (`DETECTED -> IN_REVIEW -> RECONCILED | OBSERVED -> CLOSED`) or batch uploads. Disable action controls while `isPending`, wait for HTTP `200/201` from the backend, and then call `queryClient.invalidateQueries(...)`.
- **Money & Dates:** Render exact monetary strings/numbers formatted via `Intl.NumberFormat('es-AR', ...)`; never perform financial arithmetic in JS floats. Convert UTC ISO timestamps from API to `America/Argentina/Buenos_Aires` only at render time.

## 5. Mandatory Internal Module Structure (SOLID)
Every feature module under `src/modules/<feature>/` MUST separate concerns strictly into:
- `domain/` — Domain types/models, enums, and pure business functions (zero React or Axios imports).
- `api/` — Pure HTTP calls using `httpClient` (no UI state, no toast/navigation side effects).
- `hooks/` — Custom hooks encapsulating TanStack Query/Mutations, form state management, validation, and `ProblemDetail` error parsing.
- `components/` — Focused, single-responsibility presentational or cohesive interactive components (target max ~120 lines per component).
- `pages/` — Thin container pages that strictly orchestrate `hooks/` and `components/`. **FORBIDDEN** to put `try/catch` blocks, direct `httpClient`/`fetch` calls, or large form implementations directly inside a page.

## 6. Design System ("Tinta & Papel Contable")
- **Semantic OKLCH Tokens Only:** Use exclusively the semantic tokens defined in `@theme` inside `src/index.css` (`bg-canvas`, `bg-sidebar`, `bg-surface`, `bg-surface-subtle`, `text-ink`, `text-ink-muted`, `text-ink-subtle`, `border-hairline`, `border-hairline-strong`, `bg-brand`, `bg-brand-hover`, `text-brand-accent`, `bg-brand-soft`, and `status-*`). **FORBIDDEN** to revert to generic dark sidebars (`bg-slate-900`/`bg-slate-950`) or heavy drop shadows.
- **Restrained Geometry:** Use sober border radii (`rounded-md` / `6px`) and crisp `1px` borders (`border-hairline` / `border-hairline-strong`). Avoid pillowy cards and unnecessary elevation shadows.
- **Tabular Financial Numerals:** Every financial or technical numeric value (monetary amounts, CUIT, IDs, SHA-256 hashes, timestamps, counts) **MUST** use `font-mono tabular-nums`.
- **Restrained Institutional Gradient:** The `.bg-brand-gradient` utility (`-35°` OKLCH hue shift from Prussian Blue to Teal) MUST be used sparingly — only for the AuditFlow brand mark/isotipo, the institutional login panel, or targeted active accents (such as the `3px` active nav indicator). Never apply gradients to bulk action buttons or data tables.
