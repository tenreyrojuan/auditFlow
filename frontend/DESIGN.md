---
name: AuditFlow
description: Precision financial audit, reconciliation, and immutable ledger software built on the Tinta & Papel Contable visual language.
colors:
  canvas: "oklch(0.968 0.007 85)"
  sidebar: "oklch(0.945 0.009 85)"
  surface: "oklch(1 0 0)"
  surface-subtle: "oklch(0.962 0.006 85)"
  hairline: "oklch(0.875 0.009 85)"
  hairline-strong: "oklch(0.785 0.011 85)"
  ink: "oklch(0.195 0.016 252)"
  ink-muted: "oklch(0.44 0.014 252)"
  ink-subtle: "oklch(0.50 0.012 252)"
  brand: "oklch(0.32 0.085 252)"
  brand-hover: "oklch(0.27 0.08 252)"
  brand-accent: "oklch(0.44 0.095 217)"
  brand-soft: "oklch(0.94 0.02 235)"
  status-ok-bg: "oklch(0.945 0.024 158)"
  status-ok-fg: "oklch(0.35 0.085 158)"
  status-ok-border: "oklch(0.84 0.045 158)"
  status-ok-dot: "oklch(0.50 0.12 158)"
  status-warn-bg: "oklch(0.952 0.032 82)"
  status-warn-fg: "oklch(0.40 0.095 72)"
  status-warn-border: "oklch(0.85 0.055 78)"
  status-warn-dot: "oklch(0.62 0.14 75)"
  status-danger-bg: "oklch(0.95 0.024 25)"
  status-danger-fg: "oklch(0.41 0.125 25)"
  status-danger-hover: "oklch(0.35 0.12 25)"
  status-danger-border: "oklch(0.85 0.055 25)"
  status-danger-dot: "oklch(0.52 0.17 25)"
  status-closed-bg: "oklch(0.935 0.006 252)"
  status-closed-fg: "oklch(0.38 0.012 252)"
  status-closed-border: "oklch(0.84 0.01 252)"
typography:
  page-title:
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  section-title:
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  table-header:
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.05em"
  ledger-metric:
    fontFamily: "'IBM Plex Mono', ui-monospace, monospace"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
    fontFeature: "'tnum' 1"
  data-mono:
    fontFamily: "'IBM Plex Mono', ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"
    fontFeature: "'tnum' 1"
rounded:
  control: "4px"
  container: "6px"
spacing:
  cell-x: "16px"
  cell-y: "10px"
  section-gap: "20px"
  split-gap: "24px"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.brand-hover}"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  input-control:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 12px"
  ledger-sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.container}"
---

# Design System: AuditFlow (Tinta & Papel Contable)

## Overview

**Creative North Star: "Tinta & Papel Contable"**

AuditFlow is precision accounting and financial audit software designed around the physical authority of an editorial general ledger. Every screen operates in **Operate** mode: accountants, auditors, and supervisors scan thousands of fiscal records, spot discrepancies immediately, and record immutable state transitions without decorative noise. Reference calibration sits alongside Mercury, Linear, and Stripe Dashboard: dense scannability, crisp hairline rules, unmistakable typographic hierarchy, and restrained chromatic signals.

The system rejects generic SaaS card templates and decorative AI patterns. Warm archival paper surfaces establish clear spatial separation between navigation, workspace canvas, and crisp white ledger sheets. Every visual element earns its place by answering an operational decision; chrome recedes so monetary figures, CUIT identifiers, and audit states lead.

**Operational Dials:** `ENERGY 1` (calm institutional authority), `RHYTHM 2` (consistent ledger precision with purposeful asymmetric splits where workflows demand it), `MOTION 1` (fast 100 to 150ms functional state transitions only; zero decorative loops or page-load choreography).

**Key Characteristics:**
- Four-tier warm-paper OKLCH surface hierarchy separating sidebar, canvas, table headers, and pure white data sheets.
- Structural page headers rendered directly on the canvas above a crisp 1px hairline, never boxed inside floating cards.
- Tabular monospace numerals (`IBM Plex Mono` with `font-mono tabular-nums`), left-aligned when in the leading column of a table and right-aligned for monetary figures, row counts, and trailing timestamps.
- Full-row interactive ledger tables with keyboard navigation, 2px brand-accent selection edges, and quiet trailing chevrons instead of repeated row buttons.
- Pure typographic ledger status labels differentiated strictly by font weight and semantic ink, with zero color dots or pastel badge boxes.
- Strict Spanish accounting localization across all UI copy, filter controls, actor labels, and humanized backend messages.

## Colors

The palette pairs warm archival paper neutrals (OKLCH hue `85`) with deep Prussian slate ink (hue `252`), one restrained Prussian Blue primary action color shifted `-35deg` toward Teal for focused accents, and desaturated semantic status colors tuned for WCAG AA contrast.

### Neutral & Paper Surfaces
- **Warm Paper Canvas** (`oklch(0.968 0.007 85)` / `--color-canvas`): Primary application backdrop on which structural page headers and inline filter bars sit directly.
- **Archival Sidebar** (`oklch(0.945 0.009 85)` / `--color-sidebar`): Recessed navigation rail with perceptible warmth and tonal step below the main canvas.
- **Ledger Sheet** (`oklch(1 0 0)` / `--color-surface`): Crisp white operational sheets for data tables, metric strips, intake panels, inputs, detail views, and floating toasts.
- **Ledger Header Surface** (`oklch(0.962 0.006 85)` / `--color-surface-subtle`): Tinted column headers, table footers, detail summary bands, and interactive row hover state.
- **Hairline Rule** (`oklch(0.875 0.009 85)` / `--color-hairline`): Standard 1px structural dividers, section rules, and table row separators.
- **Strong Hairline** (`oklch(0.785 0.011 85)` / `--color-hairline-strong`): Input borders, ledger `<thead>` bottom rules, and high-definition sheet boundaries.
- **Primary Ink** (`oklch(0.195 0.016 252)` / `--color-ink`): Headings, primary table values, monetary figures, and active labels.
- **Muted Ink** (`oklch(0.44 0.014 252)` / `--color-ink-muted`): Subtitles, table column headers, secondary metadata, and inactive navigation items.
- **Subtle Ink** (`oklch(0.50 0.012 252)` / `--color-ink-subtle`): Captions, timestamps, placeholders, and non-active icons (maintains >=4.5:1 AA contrast on canvas and white sheets).

### Brand & Accent
- **Prussian Brand** (`oklch(0.32 0.085 252)` / `--color-brand`): Primary CTA buttons, focus border state, and active navigation icons. Disabled primary buttons use translucent Prussian (`bg-brand/35 text-white/90 border-brand/25`) rather than muddy grey.
- **Prussian Deep** (`oklch(0.27 0.08 252)` / `--color-brand-hover`): Hover and pressed states for primary actions.
- **Ledger Teal Accent** (`oklch(0.44 0.095 217)` / `--color-brand-accent`): Focus rings, 2px left selection/hover edge on ledger rows, in-progress typographic status ink (`En revisión`, `Procesando`), and the secondary stop of `.bg-brand-gradient`.
- **Brand Wash** (`oklch(0.94 0.02 235)` / `--color-brand-soft`): Selected row highlight (`bg-brand-soft/45`), active transition toggle fill, and text selection highlight.

### Financial Semantics
- **Reconciled / Processed** (`--color-status-ok-*`): Desaturated ledger emerald ink for `Conciliada`, `Procesado`, and successful confirmation indicators.
- **Warning / Duplicate Banner** (`--color-status-warn-*`): Deep amber-ochre reserved for operational alert banners (duplicate file warnings, supervisor-only role notices).
- **Critical / Alert** (`--color-status-danger-*`): Archival crimson semibold ink for `Crítica`, `Alta`, `Detectada`, `Con errores`, and failed/rejected audit actions.
- **Closed / Neutral** (`--color-ink-muted` / `--color-status-closed-*`): Quiet normal-weight muted ink for `Media`, `Baja`, `Observada`, and `Cerrada` states.

### Named Rules
**The Tonal Paper Separation Rule.** Every spatial layer must remain distinguishable by lightness step alone: sidebar (`0.945`) < subtle header (`0.962`) < canvas (`0.968`) < pure white sheet (`1.0`). Never flatten them into indistinguishable near-white shades.

**The Typographic Ledger Status Rule.** Status and severity indicators render strictly as clean text differentiated by weight and semantic ink — never circular dots (`rounded-full`) or pastel capsule boxes:
- Critical / Alert (`Crítica`, `Alta`, `Con errores`, `Detectada`): `font-semibold text-status-danger-fg`
- Favorable (`Procesado`, `Conciliada`): `font-medium text-status-ok-fg`
- In progress (`En revisión`, `Procesando`): `font-medium text-brand-accent`
- Neutral / Closed (`Media`, `Baja`, `Observada`, `Cerrada`): `font-normal text-ink-muted`

**The Restrained Institutional Gradient Rule.** `.bg-brand-gradient` is limited exclusively to the AuditFlow brand isotipo, institutional login panel, and the 3px active navigation bar. Never apply gradients to action buttons, metric strips, or table chrome.

## Typography

**Fluid Root Scale (2.8K / 4K Ready):** The root `html` element defines `font-size: clamp(14.5px, 0.85rem + 0.2vw, 17px)` so all `rem`-based Tailwind utilities scale proportionally on high-resolution 2.8K/4K monitors without inflating density on standard notebooks. Readable UI copy must never use `text-[10px]` or `text-[11px]`: table cells and primary detail text enforce a minimum floor of `text-sm` (`0.875rem`), while metadata, section labels, and table column headers enforce a minimum floor of `text-xs` (`0.75rem`).

**UI Sans & Ledger Monospace Fonts:** `IBM Plex Sans` (weights 400, 500, 600, 700; fallback `system-ui, sans-serif`) carries all prose, headings, controls, and narrative labels; `IBM Plex Mono` (weights 400, 500, 600; fallback `ui-monospace, monospace`) with `tabular-nums` carries every financial figure, count, CUIT, record ID, SHA-256 hash, and timestamp.

### Hierarchy
- **Page Heading (`h1`)** (600 weight, `1.5rem`, tight tracking `-0.025em`): Direct on-canvas title for each operational module (`UploadsPage`, `ReconciliationPage`, `AuditPage`).
- **Ledger Metric Numeral** (`IBM Plex Mono`, 600 weight, `1.25rem` to `1.5rem`, `tabular-nums`): Primary numeric readouts inside the horizontal ledger metrics strip and the hero variance block in `AnomalyDetailPage`.
- **Section Heading (`h2`)** (600 weight, `0.875rem` to `1rem`, tracking `-0.01em`): Compact sheet headers (`Historial de cargas`, detail section headings).
- **Body, Table Cells & Detail Primary Text** (400 to 500 weight, minimum `0.875rem` / `text-sm`): All ledger table cells, primary detail fields, subtitles, and primary buttons.
- **Metadata, Section Labels & Filter Controls** (400 to 600 weight, minimum `0.75rem` / `text-xs`, never smaller): Secondary table sub-lines, `<dt>` labels, uppercase section titles, and compact column filters.
- **Header Role Label** (600 weight, `0.75rem` / `text-xs`, uppercase, `tracking-wide`, `--color-ink-muted`): Plain typographic role indicator in `AppLayout` with zero dot or pill.
- **Ledger Table Header (`th`)** (600 weight, `0.75rem` / `text-xs`, uppercase, tracking `0.05em`, `--color-ink-muted`): Interactive sortable column headers anchored over `border-hairline-strong` using `SortableColumnHeader` (`aria-sort`, `asc` / `desc` / unsorted cycle).
- **Technical / Financial Data Cell** (`IBM Plex Mono`, 400 to 500 weight, minimum `0.875rem` / `text-sm`, `tabular-nums`): Right-aligned for monetary values, row counts, and trailing timestamps; strictly left-aligned when positioned as the first column of a table, as well as for CUITs, IDs, and 8-char control hashes.

### Named Rules
**The Tabular Ledger Rule.** Every monetary amount, row counter, CUIT, identifier, hash, and timestamp must render in `font-mono tabular-nums`. The leading (first) column of every table must always align left (`text-left`) in both `<th>` and `<td>`, while monetary figures, row counts, and trailing date columns align right (`text-right`) so decimal points and digits stack vertically down the column.

## Layout

- **Application Shell (`AppLayout`):** Fixed `256px` left sidebar (`bg-sidebar`) on `lg+` collapsing to a keyboard-accessible slide-over drawer with Escape dismissal and focus return on mobile; sticky `56px` top breadcrumb bar (`bg-surface`) displaying clickable hierarchical breadcrumbs (e.g. `AuditFlow > Conciliación > Anomalía #5`), user email, and sober uppercase role text; centered `max-w-7xl` workspace canvas (`bg-canvas`, `px-4 py-6 lg:px-6`).
- **Structural Page Header (`PageHeader`):** Positioned directly on the canvas with `h1`, quiet subtitle, single right-aligned primary action (`bg-brand`), and bottom `1px` hairline rule (`border-b border-hairline pb-4`).
- **Role Quick-View Tabs & Inline Filter Bars (`ReconciliationToolbar`):** Sober underline tabs (`border-b border-hairline` with `border-b-2 border-brand` active state, zero pills) separating operational role views (`Pendientes de análisis` + scope subtitle for `ANALYST`; `Pendientes de cierre` for `SUPERVISOR`/`ADMIN`, alongside `Todas`), followed by inline filter selects directly on the canvas.
- **Full-Width Ingestion Ledger (`UploadsPage`):** `UploadsHistoryTable` spans 100% of workspace width with compact columns sized to avoid horizontal scrolling at `1280px+` (8-char control hash + discreet copy action, `Lote` and `Archivo` left-aligned, `Filas` and `Fecha` right-aligned). A single `Importar CSV` header button navigates to `/uploads/new`.
- **Ledger Metrics Strip (`ReconciliationPage`):** Horizontal 4-column bar (`grid-cols-2 lg:grid-cols-4 divide-x divide-hairline border border-hairline bg-surface rounded-md`) deriving all 4 figures exclusively from loaded API data with arbitrary-precision decimal addition (zero JS float arithmetic).
- **Dedicated Creation & Detail Pages (`NewUploadPage`, `AnomalyDetailPage`, `AuditEventDetailPage`):** All creation and inspection workflows live on dedicated routed pages inside `AppLayout` (no narrow right-anchored slide-over drawers). `NewUploadPage` (`/uploads/new`) centers the CSV intake form at `max-w-2xl`; `AnomalyDetailPage` (`/reconciliation/:id`) uses a 2-column desktop split (`lg:grid-cols-[1fr_400px] gap-6`) pairing lifecycle, variance hero, and structured metadata on the left with a sticky accounting action panel on the right; `AuditEventDetailPage` (`/audit/:id`) uses a wide 2-column read-only inspection layout separating event metadata/transition from the copyable payload sheet. All dates render in clean local time (`DD/MM/YYYY, HH:mm` / `HH:mm:ss`) without `UTC` or `(ART)` suffixes.

## Elevation & Depth

AuditFlow uses flat tonal paper layering and crisp 1px hairlines rather than drop shadows. Data tables, metric strips, detail sheets, and filter controls sit flush with zero box-shadow.

- **Shadow Vocabulary:** Only ephemeral floating toasts (`ToastProvider`, anchored `fixed bottom-5 right-5 z-50`) carry subtle elevation (`0 8px 24px -8px oklch(0.205 0.015 252 / 0.16)`) over a crisp `bg-surface` sheet with `border-hairline-strong` and a `3px` left accent (`bg-brand` or `bg-status-danger-fg`).

## Shapes

Technical, low-radius geometry reinforces accounting precision and avoids soft consumer-SaaS pillowiness:

- **Controls & Interactive Elements (`4px` / `rounded`):** Buttons, text inputs, selects, textareas, icon buttons, and navigation rows.
- **Structural Sheets (`6px` / `rounded-md` max):** Ledger table containers, horizontal metrics strips, detail panels, and floating toasts.
- **Zero Pills / Zero Status Dots:** Never use `rounded-full` pills or circular colored status dots anywhere in tables, detail pages, headers, or filter tabs.

## Components

- **Buttons (`Button`):** Technical `4px` radius, four variants (`primary`, `secondary`, `ghost`, `danger`), two sizes (`sm`, `md`). Primary disabled state uses `bg-brand/35 text-white/90 border-brand/25` for crisp visual legibility; never opaque muddy grey. All controls display a visible `2px` `brand-accent` focus ring on keyboard focus.
- **Status Labels (`StatusBadge`):** Pure typographic ledger text (`text-sm leading-5`) without dots, borders, or pastel backgrounds, styled strictly by semantic tone (`danger`: `font-semibold text-status-danger-fg`; `success`: `font-medium text-status-ok-fg`; `info`: `font-medium text-brand-accent`; `neutral`/`closed`/`warning`: `font-normal text-ink-muted`).
- **Ledger Tables (`AnomaliesTable`, `AuditLogsTable`, `UploadsHistoryTable`):** `<thead>` estrictamente de 1 fila (solo cabeceras ordenables `text-xs` uppercase `tracking-wider` con `SortableColumnHeader` y `aria-sort` sobre `border-b border-hairline-strong bg-surface-subtle`); todos los filtros viven en una única barra horizontal compacta (`flex flex-wrap items-center gap-2.5 border-b border-hairline bg-surface px-4 py-3`) sobre la tabla, con `<select>` de ancho automático (`w-auto min-w-fit appearance-none pr-8`) y `ChevronDown` para evitar truncamiento. Primary cell copy uses `text-sm` (`py-2.5`). Leading columns align left (`text-left`), while monetary amounts, row counts, and trailing timestamps align right (`text-right`). Interactive tables (`reconciliation`, `audit`) make the entire `<tr>` clickable and keyboard-activatable (`tabIndex={0}`, `Enter`/`Space`), navigating to their dedicated detail route (`/reconciliation/:id`, `/audit/:id`) with `bg-surface-subtle` hover, a `2px` left `brand-accent` border on the leading cell, and a quiet trailing `ChevronRight` icon.
- **CSV Upload Page (`NewUploadPage`):** Dedicated `/uploads/new` page with back link to `/uploads`, centered `max-w-2xl` sheet containing source selector, drag-and-drop/file picker dropzone, secondary `Descargar plantilla CSV` button (`plantilla_auditflow.csv`), validation/error feedback, and pessimistic submit footer (`Confirmar importación`) that redirects to `/uploads` with a confirmation Toast on success.
- **Floating Toast Notifications (`ToastProvider` / `useToast`):** Ephemeral bottom-right notifications (`fixed bottom-5 right-5 z-50`, 5s auto-dismiss, manual close button) styled in Tinta & Papel (`bg-surface`, `border-hairline-strong`, `3px` left accent in `bg-brand` or `bg-status-danger-fg`) used for reconciliation run summaries, CSV upload confirmations, and anomaly state transitions instead of full-width pastel banners.
- **Domain Translation Layer (`domainLabels.ts`):** Pure translation maps and `humanizeBackendText(...)` + `formatActorDisplay(...)` ensuring zero backend enums, `SNAKE_CASE`, English phrases, or technical prefixes (`USR-1` -> `Usuario #1` or email) ever render in the UI.

## Do's and Don'ts

### Do:
- **Do** render page titles, subtitles, primary actions, quick-view underline tabs, and filter toolbars directly on the warm paper canvas (`bg-canvas`), separated from workspace content by crisp hairlines.
- **Do** make every inspectable ledger row (`<tr>`) interactive across its full width with `cursor-pointer`, keyboard `Enter`/`Space` activation, tonal hover (`hover:bg-surface-subtle`), a `2px` `brand-accent` left border on hover/selection, and a single subtle `ChevronRight` at the trailing edge.
- **Do** render all statuses and severities as clean typographic ledger text differentiated only by weight and semantic ink, and align the first column of every table strictly left (`text-left`).
- **Do** translate every backend enum, English phrase, and technical user code (`USR-1` -> `Usuario #1`) through `src/shared/domain/domainLabels.ts`, and use controlled Spanish `<select>` controls for finite filter sets.
- **Do** keep `UploadsHistoryTable` at 100% width without horizontal scrolling on `1280px+` screens, triggering CSV upload from a single header button to `/uploads/new`, and deliver ephemeral action feedback via floating `ToastProvider` notifications.
- **Do** compute and format monetary aggregates using exact string/decimal math (never JS floating-point arithmetic) and wait for HTTP `200/201` before updating financial state (pessimistic UI).

### Don't:
- **Don't** add a second filter row inside `<thead>`: `<thead>` must remain strictly 1 row of sortable column headers, with all search and filter controls placed in a single compact horizontal filter bar above the table.
- **Don't** wrap page headers inside floating white cards (`card-itis`), or place full-width pastel feedback banners below metric strips.
- **Don't** squeeze creation forms or detail/audit inspections into narrow right slide-over drawers when a dedicated routed page provides proper breathing room.
- **Don't** repeat bordered action buttons (`Revisar`, `Inspeccionar`) on every row of a ledger table or duplicate upload CTAs across header and body.
- **Don't** render colored status dots (`rounded-full`) or pastel capsule badges in tables, detail pages, or headers, or display `UTC` / `(ART)` annotations next to formatted local dates.
- **Don't** leak raw backend enums (`DUPLICATE_RECORD`, `STATUS_TRANSITION`, `RECONCILIATION_ANOMALY`), `SNAKE_CASE`, technical IDs (`USR-1`), raw CSV technical header dumps, or English text into UI copy.
- **Don't** squeeze operational tables into narrow multi-column layouts that introduce horizontal scrolling on desktop viewports.
- **Don't** use pill radii (`rounded-full`) on buttons, tabs, inputs, or cards, muddy grey fills on disabled primary buttons, or em dashes (`—`) in UI copy.
