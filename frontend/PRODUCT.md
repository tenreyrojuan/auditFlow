# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Corporate finance, accounting, and internal audit teams (`ANALYST`, `SUPERVISOR`, `ADMIN`) who run periodic closings, upload bank and fiscal statements, investigate discrepancies, and sign off on resolutions.
- **Secondary visitors on `/`:** Internal corporate stakeholders and technical or business evaluators reviewing AuditFlow's accounting rigor and audit traceability before signing in.

## Product Purpose

AuditFlow replaces manual spreadsheet reconciliation with controlled CSV ingestion, exact monetary matching, severity-based anomaly resolution under role segregation, and an immutable audit trail ready for Power BI reporting. Success on the public entry surface means visitors immediately understand AuditFlow's accounting discipline and enter `/login` (or jump straight to `/reconciliation` when already authenticated) without friction.

## Positioning

Purpose-built corporate reconciliation and audit control software where every financial figure is processed with fixed decimal precision, duplicate files and vouchers are blocked before settlement, analyst investigation is separated from supervisor closure, and every state change is preserved in an append-only audit log exposed to read-only Power BI views.

## Operating Context

- Desktop-first corporate accounting workstations alongside tablet and mobile checks during closing cycles.
- Periodic financial closings reconciling AFIP purchase/sales books, bank statements, and ERP ledger entries.
- External BI consumption through Power BI Desktop connected to read-only reporting views.
- Strict Spanish accounting terminology (rioplatense/neutro contable) across every user-facing label; internal implementation terminology (hash algorithms, SQL column types, view identifiers) stays out of public marketing copy.

## Capabilities and Constraints

- Controlled CSV ingestion with duplicate file and duplicate voucher detection.
- Automated reconciliation across bank statements and accounting vouchers with severity classification (`Crítica`, `Alta`, `Media`, `Baja`) and controlled lifecycle transitions (`Detectada`, `En revisión`, `Conciliada`, `Observada`, `Cerrada`).
- Role-based access control (`ANALYST`, `SUPERVISOR`, `ADMIN`) enforced on every private route and API call.
- Append-only audit log visible to supervisors and administrators, with Power BI reporting readiness.
- Public `/` entry route coexists with intact `/login` authentication flow; authenticated sessions on `/` get direct access to `/reconciliation`; unknown routes (`*`) redirect to `/`.
- No backend API calls or environment changes for the public landing page.

## Brand Commitments

- **Name:** AuditFlow
- **Voice:** Sober, precise, institutional Spanish accounting tone; zero hype, zero marketing buzzwords, zero em dashes (`—`).
- **Existing visual system:** Documented in `frontend/DESIGN.md` ("Tinta & Papel Contable") with `IBM Plex Sans`, `IBM Plex Mono`, warm archival paper surfaces, deep Prussian navy brand authority, and sharp technical geometry.

## Evidence on Hand

- Live authenticated workspace modules: `Cargas CSV`, `Conciliación`, and `Auditoría`.
- Public hero preview uses synthetic, explicitly labeled illustrative closing rows (`Datos de ejemplo`) rather than live customer metrics.
- No customer logos, testimonials, or compliance certifications are present and none may be fabricated.

## Product Principles

- **Accounting honesty first:** Show real mechanisms and explicitly label illustrative previews; never invent statistics or claims.
- **Clarity over technical jargon:** Public copy speaks in finance and audit outcomes, not backend implementation details.
- **Frictionless access for active teams:** Authenticated users visiting `/` can go straight to `/reconciliation` without repeating `/login`.
- **Cohesive institutional authority:** The public entry page belongs unmistakably to the same ledger world as `/login` and the authenticated workspace.

## Accessibility & Inclusion

- WCAG AA contrast (`>= 4.5:1` body text, `>= 3:1` large text).
- Full keyboard navigation with visible focus rings, semantic landmarks (`header`, `nav`, `main`, `footer`), minimum 44px touch targets on mobile, and `prefers-reduced-motion` compliance.
