import { Shield } from 'lucide-react';

export function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2 text-slate-900">
          <Shield className="h-5 w-5" aria-hidden="true" />
          <h1 className="text-lg font-semibold">AuditFlow — Acceso</h1>
        </div>
        <p className="text-sm text-slate-600">
          Esqueleto inicial del módulo de autenticación. Se implementará en Fase 1.
        </p>
      </section>
    </div>
  );
}
