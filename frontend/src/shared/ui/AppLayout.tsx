import {
  AlertTriangle,
  ChevronRight,
  FileSpreadsheet,
  type LucideIcon,
  LogOut,
  Menu,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import type { UserRole } from '@/modules/auth/domain/auth.types';
import { Button } from '@/shared/ui/Button';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  allowedRoles?: readonly UserRole[];
}

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/uploads', label: 'Cargas CSV', icon: FileSpreadsheet },
  { to: '/reconciliation', label: 'Conciliación', icon: Scale },
  {
    to: '/audit',
    label: 'Auditoría',
    icon: ShieldCheck,
    allowedRoles: ['SUPERVISOR', 'ADMIN'],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  ANALYST: 'Analista',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Administrador',
};

interface BreadcrumbSegment {
  label: string;
  to?: string;
}

function safeDecodeSegment(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function resolveBreadcrumbs(pathname: string): readonly BreadcrumbSegment[] {
  const uploadNewMatch = /^\/uploads\/new\/?$/.exec(pathname);
  if (uploadNewMatch) {
    return [
      { label: 'Cargas CSV', to: '/uploads' },
      { label: 'Importar CSV' },
    ];
  }

  const anomalyDetailMatch = /^\/reconciliation\/([^/]+)\/?$/.exec(pathname);
  const anomalyIdSegment = anomalyDetailMatch?.[1];
  if (anomalyIdSegment) {
    return [
      { label: 'Conciliación', to: '/reconciliation' },
      { label: `Anomalía #${safeDecodeSegment(anomalyIdSegment)}` },
    ];
  }

  const auditDetailMatch = /^\/audit\/([^/]+)\/?$/.exec(pathname);
  const auditIdSegment = auditDetailMatch?.[1];
  if (auditIdSegment) {
    return [
      { label: 'Auditoría', to: '/audit' },
      { label: `Evento #${safeDecodeSegment(auditIdSegment)}` },
    ];
  }

  const matched = NAV_ITEMS.find((item) => pathname.startsWith(item.to));
  return [{ label: matched ? matched.label : 'Panel Contable' }];
}

export function AppLayout() {
  const { user, logout, forbiddenNotice, clearForbiddenNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (!item.allowedRoles) {
      return true;
    }
    return user ? item.allowedRoles.includes(user.role) : false;
  });

  const breadcrumbs = resolveBreadcrumbs(location.pathname);

  const closeMobileMenu = useCallback((restoreFocus = true) => {
    setMobileMenuOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => menuTriggerRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMobileMenu(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen, closeMobileMenu]);

  const handleLogout = () => {
    navigate('/login', { replace: true, state: null });
    logout();
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Cerrar menú lateral"
          onClick={() => closeMobileMenu(true)}
          className="fixed inset-0 z-20 bg-ink/40 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        id="sidebar-navigation"
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-hairline bg-sidebar transition-transform duration-150 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-hairline px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="bg-brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded text-white">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-ink">AuditFlow</p>
              <p className="truncate text-[11px] text-ink-muted">Auditoría Contable</p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => closeMobileMenu(true)}
            aria-label="Cerrar navegación"
            className="inline-flex h-10 w-10 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4" aria-label="Navegación principal">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Módulos
          </p>
          <div className="space-y-0.5">
            {visibleNavItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => closeMobileMenu(false)}
                className={({ isActive }) =>
                  `group relative flex min-h-11 items-center gap-3 overflow-hidden rounded border px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 lg:min-h-0 ${
                    isActive
                      ? 'border-hairline bg-surface font-medium text-ink'
                      : 'border-transparent font-normal text-ink-muted hover:bg-canvas/70 hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="bg-brand-gradient absolute inset-y-0 left-0 w-[3px]"
                      />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive ? 'text-brand' : 'text-ink-subtle group-hover:text-ink-muted'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>

        {user && (
          <div className="border-t border-hairline px-5 py-3">
            <p className="text-[11px] font-medium text-ink-subtle">Espacio de trabajo</p>
            <p
              className="mt-0.5 truncate font-mono text-xs tabular-nums text-ink"
              title={user.tenantId}
            >
              {user.tenantId}
            </p>
          </div>
        )}
      </aside>

      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-hairline bg-surface px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir navegación"
              aria-expanded={mobileMenuOpen}
              aria-controls="sidebar-navigation"
              className="-ml-2 inline-flex h-10 w-10 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <nav aria-label="Ubicación actual" className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden shrink-0 text-ink-subtle sm:inline">AuditFlow</span>
              {breadcrumbs.map((crumb, index) => {
                const isLast = index === breadcrumbs.length - 1;
                return (
                  <Fragment key={`${crumb.label}-${index}`}>
                    <ChevronRight
                      className={`h-3.5 w-3.5 shrink-0 text-ink-subtle ${
                        index === 0 ? 'hidden sm:inline' : 'inline'
                      }`}
                      aria-hidden="true"
                    />
                    {crumb.to && !isLast ? (
                      <Link
                        to={crumb.to}
                        className="truncate rounded text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        aria-current="page"
                        className="truncate font-semibold tracking-tight text-ink"
                      >
                        {crumb.label}
                      </span>
                    )}
                  </Fragment>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {user && (
              <div className="flex items-center gap-3">
                <span
                  className="hidden max-w-52 truncate font-mono text-xs text-ink-muted sm:inline"
                  title={user.email}
                >
                  {user.email}
                </span>
                <span className="hidden h-3.5 w-px bg-hairline sm:inline-block" aria-hidden="true" />
                <span className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {ROLE_LABELS[user.role]}
                </span>
              </div>
            )}

            <div className="h-4 w-px bg-hairline" aria-hidden="true" />

            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 lg:px-6">
          <div className="mx-auto max-w-7xl">
            {forbiddenNotice && (
              <div
                role="alert"
                className="mb-5 flex items-center justify-between gap-3 rounded-md border border-status-warn-border bg-status-warn-bg px-4 py-3 text-sm text-status-warn-fg"
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{forbiddenNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={clearForbiddenNotice}
                  aria-label="Descartar aviso"
                  className="rounded p-1 text-status-warn-fg transition-colors hover:bg-status-warn-border/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
