const CURRENT_YEAR = new Date().getFullYear();

export function LandingFooter() {
  return (
    <footer className="mt-auto border-t border-hairline bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <p>© {CURRENT_YEAR} AuditFlow</p>
        <p>Entorno corporativo de control contable</p>
      </div>
    </footer>
  );
}
