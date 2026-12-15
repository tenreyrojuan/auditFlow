---
version: 1
slug: "src-modules-landing-pages-landingpage-tsx"
primary_target: "src/modules/landing/pages/LandingPage.tsx"
related_targets: ["src/app/router.tsx"]
---

# Surface Brief: Public Hero Page (`/`)

- **Scope:** Public landing page at `/` (`src/modules/landing/pages/LandingPage.tsx`) plus router integration (`src/app/router.tsx`).
- **Mode:** Persuade (within AuditFlow's established corporate institutional world from `frontend/DESIGN.md`).
- **Audience:** Internal finance, accounting, and audit teams (`ANALYST`, `SUPERVISOR`, `ADMIN`) entering their closing workspace, plus corporate stakeholders and evaluators reviewing AuditFlow's accounting rigor.
- **Primary Job:** Establish immediate institutional accounting authority, demonstrate reconciliation status clarity interactively on clearly labeled sample data, and route visitors directly to `/login` (or `/reconciliation` when already authenticated).
- **Proof & Honesty:** Interactive reconciliation preview table (`Todos`, `Conciliado`, `Desvío`, `Pendiente`) backed by exact decimal arithmetic (`monetary.ts`) and explicitly labeled `Datos de ejemplo`, paired with three verifiable product capabilities written strictly in plain business Spanish.
- **Constraints:** Preserve `/login` untouched, keep existing backend API/env untouched, honor `DESIGN.md` ("Tinta & Papel Contable") OKLCH tokens, keep `"Auditoría y Conciliación Financiera"` above H1 as a crisp rectangular `4px` technical label (owner-confirmed R-09/DESIGN.md reconciliation), redirect unknown `*` routes to `/`, and keep active sessions on `/` able to navigate straight to `/reconciliation` via `"Ir al panel"`.

## Direction contract

- **THESIS:** AuditFlow opens with a working reconciliation ledger sheet anchored by the deep Prussian navy institutional band from `/login`, refusing generic SaaS gradient hero cards, decorative fluff, and invented marketing stats.
- **OWN-WORLD:** Warm archival paper canvas (`--color-canvas`), crisp white operational sheets (`--color-surface`) framed by `1px` hairlines (`--color-hairline`), deep Prussian slate ink (`--color-ink`), Prussian navy primary actions (`--color-brand`), restrained `.bg-brand-gradient` + `.bg-ledger-grid` strictly on the isotipo and reconciliation sheet header, `IBM Plex Sans` + `IBM Plex Mono` (`tabular-nums`), sharp `4px`/`6px` geometry, and pure typographic status ink (`Conciliado`, `Desvío`, `Pendiente`).
- **STORY:** The visitor immediately sees how AuditFlow reconciles statements and vouchers with exact monetary clarity, tests filtering by status on the sample closing sheet, understands the three operational guarantees (duplicate control, exact reconciliation, immutable Power BI-ready audit trail), and proceeds cleanly to `/login` or `/reconciliation`.
- **FIRST VIEWPORT:** Sticky `64px` white navbar (`AuditFlow` brand left, `"Iniciar sesión"` or `"Ir al panel"` right) above a `12`-column asymmetric split (`5` cols left editorial block with rectangular `"Auditoría y Conciliación Financiera"` label, balanced H1, concise subtitle, and `"Acceder a la plataforma"` / `"Ir al panel"` CTA; `7` cols right interactive reconciliation preview sheet topped by the Prussian navy band, closing summary strip, working underline status filters, and responsive ledger table).
- **FORM:** Code-led extension inside the established `Tinta & Papel Contable` world; `seed: none (pinned)` — "Debe mantener la misma identidad visual sobria y corporativa que /login" plus owner-confirmed decisions on warm paper canvas with Prussian navy preview header band, interactive labeled sample ledger, unified 3-column hairline pillars sheet, and minimalist corporate footer.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
