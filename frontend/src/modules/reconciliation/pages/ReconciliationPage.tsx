import { Scale } from 'lucide-react';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export function ReconciliationPage() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-slate-700" aria-hidden="true" />
          <h1 className="text-lg font-semibold text-slate-900">Conciliación y Anomalías</h1>
        </div>
        <StatusBadge label="Fase 3" tone="warning" />
      </div>
      <p className="text-sm text-slate-600">
        Esqueleto del tablero de anomalías con paginación server-side y transiciones de estado pesimistas.
      </p>
    </section>
  );
}
