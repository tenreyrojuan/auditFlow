import { FileSpreadsheet } from 'lucide-react';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export function UploadsPage() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-slate-700" aria-hidden="true" />
          <h1 className="text-lg font-semibold text-slate-900">Ingesta de Lotes Financieros</h1>
        </div>
        <StatusBadge label="Fase 2" tone="info" />
      </div>
      <p className="text-sm text-slate-600">
        Esqueleto del módulo de carga idempotente por SHA-256 y seguimiento de jobs batch.
      </p>
    </section>
  );
}
