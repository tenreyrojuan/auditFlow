import { Lock, ShieldAlert, X } from 'lucide-react';
import { useEffect } from 'react';
import type { UserRole } from '@/modules/auth/domain/auth.types';
import { AnomalyTransitionForm } from '@/modules/reconciliation/components/AnomalyTransitionForm';
import {
  ANOMALY_SEVERITY_LABELS,
  ANOMALY_SEVERITY_TONES,
  ANOMALY_STATUS_LABELS,
  ANOMALY_STATUS_TONES,
  formatCuit,
  formatCurrencyArs,
  formatIsoLocalDate,
  formatUtcToBaDateTime,
  getAllowedTransitions,
  requiresSupervisorToClose,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type {
  ReconciliationAnomaly,
  TransitionAnomalyInput,
} from '@/modules/reconciliation/domain/reconciliation.types';
import type { ApiError } from '@/shared/types/problemDetail';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface AnomalyDetailDrawerProps {
  anomaly: ReconciliationAnomaly;
  userRole: UserRole;
  isSubmitting: boolean;
  transitionError: ApiError | null;
  onClose: () => void;
  onTransition: (input: TransitionAnomalyInput) => void;
}

export function AnomalyDetailDrawer({
  anomaly,
  userRole,
  isSubmitting,
  transitionError,
  onClose,
  onTransition,
}: AnomalyDetailDrawerProps) {
  const allowedTransitions = getAllowedTransitions(anomaly.status, userRole);
  const blockedByRole = requiresSupervisorToClose(anomaly.status, userRole);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const linkedRecords = [
    anomaly.primaryRecordId !== null ? `#${anomaly.primaryRecordId}` : null,
    anomaly.secondaryRecordId !== null ? `#${anomaly.secondaryRecordId}` : null,
  ]
    .filter((entry): entry is string => entry !== null)
    .join(' / ');

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={`Detalle de anomalía ${anomaly.id}`}>
      <button
        type="button"
        aria-label="Cerrar panel de detalle"
        disabled={isSubmitting}
        onClick={onClose}
        className="fixed inset-0 bg-ink/25 disabled:cursor-not-allowed"
      />

      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-hairline bg-surface">
        <header className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold tabular-nums text-ink-muted">
                #{anomaly.id}
              </span>
              <span className="truncate font-mono text-xs font-medium text-ink">
                {anomaly.ruleCode}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                label={ANOMALY_SEVERITY_LABELS[anomaly.severity]}
                tone={ANOMALY_SEVERITY_TONES[anomaly.severity]}
              />
              <StatusBadge
                label={ANOMALY_STATUS_LABELS[anomaly.status]}
                tone={ANOMALY_STATUS_TONES[anomaly.status]}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <section className="rounded-md border border-hairline bg-surface-subtle p-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
              Descripción del desvío
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink">{anomaly.description}</p>
          </section>

          <dl className="grid grid-cols-2 gap-3 rounded-md border border-hairline p-3.5 text-xs">
            <div>
              <dt className="text-ink-subtle">CUIT</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink">{formatCuit(anomaly.cuit)}</dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Fecha comprobante</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink">
                {formatIsoLocalDate(anomaly.issueDate)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Monto esperado</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink">
                {formatCurrencyArs(anomaly.expectedAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Monto registrado</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink">
                {formatCurrencyArs(anomaly.actualAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Variación</dt>
              <dd className="mt-0.5 font-mono font-medium tabular-nums text-ink">
                {formatCurrencyArs(anomaly.varianceAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Registros origen</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink">{linkedRecords || '—'}</dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Detectada</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink-muted">
                {formatUtcToBaDateTime(anomaly.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-subtle">Resuelta</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-ink-muted">
                {formatUtcToBaDateTime(anomaly.resolvedAt)}
              </dd>
            </div>
          </dl>

          {anomaly.resolutionNotes && (
            <section className="rounded-md border border-hairline bg-surface-subtle p-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Nota de resolución vigente
              </h2>
              <p className="mt-1 whitespace-pre-wrap text-xs text-ink">{anomaly.resolutionNotes}</p>
            </section>
          )}

          {anomaly.status === 'CLOSED' && (
            <div className="flex items-start gap-2.5 rounded-md border border-status-closed-border bg-status-closed-bg px-3.5 py-3 text-xs text-status-closed-fg">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">Anomalía cerrada e inmutable</p>
                <p className="mt-0.5">
                  El cierre definitivo quedó registrado en auditoría y no admite modificaciones.
                </p>
              </div>
            </div>
          )}

          {blockedByRole && (
            <div className="flex items-start gap-2.5 rounded-md border border-status-warn-border bg-status-warn-bg px-3.5 py-3 text-xs text-status-warn-fg">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">
                  El cierre definitivo requiere rol Supervisor o Administrador
                </p>
                <p className="mt-0.5">
                  Tu rol actual no permite cerrar anomalías conciliadas u observadas.
                </p>
              </div>
            </div>
          )}

          {allowedTransitions.length > 0 && (
            <AnomalyTransitionForm
              key={`${anomaly.id}-${anomaly.status}`}
              anomalyId={anomaly.id}
              allowedTransitions={allowedTransitions}
              isSubmitting={isSubmitting}
              error={transitionError}
              onSubmit={onTransition}
            />
          )}
        </div>
      </aside>
    </div>
  );
}
