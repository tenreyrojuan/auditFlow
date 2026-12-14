import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled application render error:', error, info.componentStack);
  }

  private readonly handleReload = () => {
    window.location.reload();
  };

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
        <section className="w-full max-w-md rounded-md border border-hairline bg-surface px-6 py-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md border border-status-danger-border bg-status-danger-bg text-status-danger-fg">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">
            Ocurrió un error inesperado
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            No pudimos renderizar esta vista correctamente. Recargá la aplicación para continuar.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-md border border-brand bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:border-brand-hover hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Recargar aplicación
          </button>
        </section>
      </main>
    );
  }
}

export function RouteErrorFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <section className="w-full max-w-md rounded-md border border-hairline bg-surface px-6 py-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-md border border-status-danger-border bg-status-danger-bg text-status-danger-fg">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight text-ink">
          No se pudo cargar la página
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          Se produjo un fallo al navegar a esta ruta. Intentá recargar o volver al inicio.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.assign('/reconciliation')}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-brand bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:border-brand-hover hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30"
          >
            Ir a Conciliación
          </button>
        </div>
      </section>
    </main>
  );
}
