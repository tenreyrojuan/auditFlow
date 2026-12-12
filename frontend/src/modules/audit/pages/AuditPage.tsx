import { ShieldCheck } from 'lucide-react';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export function AuditPage() {
  return (
    <section className="rounded-md border border-hairline bg-surface p-6">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand" aria-hidden="true" />
          <h1 className="text-lg font-semibold tracking-tight text-ink">
            Registro Inmutable de Auditoría
          </h1>
        </div>
        <StatusBadge label="Fase 1" tone="neutral" />
      </div>
      <p className="text-sm text-ink-muted">
        Esqueleto del módulo de trazabilidad de cambios de estado y acciones críticas.
      </p>
    </section>
  );
}
