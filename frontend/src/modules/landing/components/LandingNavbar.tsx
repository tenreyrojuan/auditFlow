import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface LandingNavbarProps {
  isAuthenticated: boolean;
}

export function LandingNavbar({ isAuthenticated }: LandingNavbarProps) {
  const actionPath = isAuthenticated ? '/reconciliation' : '/login';
  const actionLabel = isAuthenticated ? 'Ir al panel' : 'Iniciar sesión';

  return (
    <header className="sticky top-0 z-20 border-b border-hairline bg-surface/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          <span className="bg-brand-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight text-ink">AuditFlow</span>
        </Link>

        <nav aria-label="Acceso a la plataforma">
          <Link
            to={actionPath}
            className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-md border border-brand bg-brand px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:border-brand-hover hover:bg-brand-hover active:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:min-h-10"
          >
            {actionLabel}
          </Link>
        </nav>
      </div>
    </header>
  );
}
