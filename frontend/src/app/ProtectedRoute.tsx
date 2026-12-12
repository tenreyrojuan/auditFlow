import { ArrowLeft, Loader2, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import type { UserRole } from '@/modules/auth/domain/auth.types';

interface ProtectedRouteProps {
  allowedRoles?: readonly UserRole[];
  children?: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="flex items-center gap-3 rounded-md border border-hairline bg-surface px-5 py-3.5 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
          <span>Validando sesión...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <section className="mx-auto flex max-w-lg flex-col items-center rounded-md border border-hairline bg-surface px-6 py-10 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-md border border-status-danger-border bg-status-danger-bg text-status-danger-fg">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <span className="rounded-md border border-hairline bg-surface-subtle px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums text-ink-muted">
          ERROR 403
        </span>
        <h1 className="mt-3 text-lg font-semibold tracking-tight text-ink">Acceso denegado</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Tu perfil actual no cuenta con permisos suficientes para visualizar esta sección.
        </p>
        <Link
          to="/reconciliation"
          className="mt-6 inline-flex items-center gap-2 rounded-md border border-brand bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:border-brand-hover hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver a Conciliación
        </Link>
      </section>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
