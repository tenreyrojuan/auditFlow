import { FileSpreadsheet, LogOut, Scale, ShieldCheck } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { Button } from '@/shared/ui/Button';

const NAV_ITEMS = [
  { to: '/uploads', label: 'Ingesta', icon: FileSpreadsheet },
  { to: '/reconciliation', label: 'Conciliación', icon: Scale },
  { to: '/audit', label: 'Auditoría', icon: ShieldCheck },
] as const;

export function AppLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <span className="text-base font-semibold tracking-tight text-slate-900">
              AuditFlow
            </span>
            <nav className="flex items-center gap-1" aria-label="Navegación principal">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {user && (
              <span className="text-xs text-slate-600">
                {user.email} ({user.role})
              </span>
            )}
            <Button variant="ghost" onClick={logout} aria-label="Cerrar sesión">
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Salir
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
