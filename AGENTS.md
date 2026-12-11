# AuditFlow — Global Monorepo Rules (`AGENTS.md`)

## 1. Purpose & Architecture
- **Domain:** Financial audit, reconciliation, anomaly detection, and Power BI reporting over MySQL 8.4 LTS.
- **Structure:** Monorepo with `/backend` (Java 25 + Spring Boot 3.5.x Modular Monolith + pragmatic Hexagonal) and `/frontend` (React 19 + TypeScript + Vite + Tailwind CSS v4 Screaming Architecture).
- **Timezone:** All timestamps are persisted and exchanged in **UTC** (`TIMESTAMP(6)` in MySQL, ISO-8601 UTC in JSON). Convert to `America/Argentina/Buenos_Aires` only at the UI presentation layer or BI reporting layer.
- **Module-specific rules:** Always read `/backend/AGENTS.md` before touching Java/SQL and `/frontend/AGENTS.md` before touching React/TS.

## 2. Language Convention
- **Code, identifiers, packages, SQL schemas, API paths, git commits, technical comments:** Strict **English**.
- **UI labels, validation messages, business anomaly descriptions, audit reasons:** **Spanish** (rioplatense/neutro contable).

## 3. Critical Prohibitions
- **NO physical `DELETE`** on financial, ingestion, reconciliation, or audit tables. Use `deleted_at` (soft delete) where allowed; `audit_logs` is strictly append-only.
- **NO floating-point types** (`float`, `double`, JS unchecked float math) for money. Backend uses `BigDecimal` + MySQL `DECIMAL(19,4)`; frontend formats exact values returned by the API.
- **NO Lombok** in backend; **NO H2** in tests (Testcontainers MySQL 8.4 only).
- **NO optimistic UI updates** on financial state transitions; wait for HTTP `200/201`.
- **NO cross-module database shortcuts:** modules communicate through application interfaces/events, never by mutating another module's JPA entities directly.
- **NO secrets in git:** read credentials and JWT keys strictly from environment variables (`.env` is ignored; keep `.env.example` updated).

## 4. API & Security Baseline
- REST prefix: `/api/v1/...`, stateless `Authorization: Bearer <JWT>` authentication.
- Roles: `ANALYST`, `SUPERVISOR`, `ADMIN`. Enforce authorization on every non-auth endpoint.
- Errors follow **RFC 7807 `ProblemDetail`** (`application/problem+json`).
- Power BI connects exclusively to read-only SQL views (`vw_pbi_*`) defined in Flyway migrations.
