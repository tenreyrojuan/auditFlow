import { Lock, ShieldAlert, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { UserRole } from '@/modules/auth/domain/auth.types';
import { AnomalyLifecycleStepper } from '@/modules/reconciliation/components/AnomalyLifecycleStepper';
import { AnomalyTransitionForm } from '@/modules/reconciliation/components/AnomalyTransitionForm';
import {
  ANOMALY_SEVERITY_LABELS,
  ANOMALY_SEVERITY_TONES,
  formatCuit,
  formatCurrencyArs,
  formatIsoLocalDate,
  formatUtcToBaDateTime,
  getAllowedTransitions,
  getAnomalyPrimaryAmount,
  requiresSupervisorToClose,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type {
  ReconciliationAnomaly,
  TransitionAnomalyInput,
} from '@/modules/reconciliation/domain/reconciliation.types';
import { formatRuleCode, humanizeBackendText } from '@/shared/domain/domainLabels';
import type { ApiError } from '@/shared/types/problemDetail';
import { Button } from '@/shared/ui/Button';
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
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, []);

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

  const readableRuleTitle = formatRuleCode(anomaly.ruleCode);
  const readableDescription = humanizeBackendText(anomaly.description);
  const readableResolutionNotes = anomaly.resolutionNotes
    ? humanizeBackendText(anomaly.resolutionNotes)
    : null;
  const heroVariance = getAnomalyPrimaryAmount(anomaly);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle de anomalía ${anomaly.id}`}
    >
      <button
        type="button"
        aria-label="Cerrar panel de detalle"
        disabled={isSubmitting}
        onClick={onClose}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[1px] disabled:cursor-not-allowed"
      />

      <aside
        ref={panelRef}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-hairline-strong bg-surface shadow-[-12px_0_32px_-8px_oklch(0.205_0.015_252/0.18)] focus:outline-none"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline bg-surface-subtle/75 px-5 py-4">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-ink-muted">
              #{anomaly.id}
            </span>
            <h2
              className="truncate text-base font-semibold tracking-tight text-ink"
              title={readableRuleTitle}
            >
              {readableRuleTitle}
            </h2>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-transparent text-ink-muted transition-colors hover:border-hairline hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <AnomalyLifecycleStepper status={anomaly.status} />

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4">
          <section className="overflow-hidden rounded-md border border-hairline bg-surface">
            <div className="border-b border-hairline bg-surface-subtle/60 px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Variación detectada
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-ink">
                {formatCurrencyArs(heroVariance)}
              </p>
            </div>
            <dl className="grid grid-cols-2 divide-x divide-hairline">
              <div className="px-4 py-3">
                <dt className="text-xs text-ink-muted">Importe esperado</dt>
                <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-ink">
                  {formatCurrencyArs(anomaly.expectedAmount)}
                </dd>
              </div>
              <div className="px-4 py-3">
                <dt className="text-xs text-ink-muted">Importe registrado</dt>
                <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-ink">
                  {formatCurrencyArs(anomaly.actualAmount)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-md border border-hairline bg-surface-subtle/60 px-4 py-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Descripción del desvío
            </h3>
            <p className="mt-1.5 break-words text-sm leading-relaxed text-ink">
              {readableDescription}
            </p>
          </section>

          <dl className="grid grid-cols-2 overflow-hidden rounded-md border border-hairline bg-surface">
            <div className="border-b border-r border-hairline px-4 py-3">
              <dt className="text-xs text-ink-muted">Prioridad</dt>
              <dd className="mt-1">
                <StatusBadge
                  label={ANOMALY_SEVERITY_LABELS[anomaly.severity]}
                  tone={ANOMALY_SEVERITY_TONES[anomaly.severity]}
                />
              </dd>
            </div>
            <div className="border-b border-hairline px-4 py-3">
              <dt className="text-xs text-ink-muted">CUIT</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {formatCuit(anomaly.cuit)}
              </dd>
            </div>
            <div className="border-b border-r border-hairline px-4 py-3">
              <dt className="text-xs text-ink-muted">Fecha comprobante</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {formatIsoLocalDate(anomaly.issueDate)}
              </dd>
            </div>
            <div className="border-b border-hairline px-4 py-3">
              <dt className="text-xs text-ink-muted">Comprobantes vinculados</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {linkedRecords || '-'}
              </dd>
            </div>
            <div className="border-r border-hairline px-4 py-3">
              <dt className="text-xs text-ink-muted">Detectada</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {formatUtcToBaDateTime(anomaly.createdAt)}
              </dd>
            </div>
            <div className="px-4 py-3">
              <dt className="text-xs text-ink-muted">Resuelta</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink-muted">
                {formatUtcToBaDateTime(anomaly.resolvedAt)}
              </dd>
            </div>
          </dl>

          {readableResolutionNotes && (
            <section className="rounded-md border border-hairline bg-surface-subtle/60 px-4 py-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Nota de resolución vigente
              </h3>
              <p className="mt-1.5 break-words whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {readableResolutionNotes}
              </p>
            </section>
          )}

          {anomaly.status === 'CLOSED' && (
            <div className="flex items-start gap-2.5 rounded-md border border-status-closed-border bg-status-closed-bg px-4 py-3 text-sm text-status-closed-fg">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">Anomalía cerrada e inmutable</p>
                <p className="mt-0.5 text-xs">
                  El cierre definitivo quedó registrado en auditoría y no admite modificaciones.
                </p>
              </div>
            </div>
          )}

          {blockedByRole && (
            <div className="flex items-start gap-2.5 rounded-md border border-status-warn-border bg-status-warn-bg px-4 py-3 text-sm text-status-warn-fg">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">
                  El cierre definitivo requiere rol Supervisor o Administrador
                </p>
                <p className="mt-0.5 text-xs">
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

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-hairline bg-surface-subtle/75 px-5 py-3">
          <span className="text-xs text-ink-subtle">
            Presioná{' '}
            <kbd className="rounded border border-hairline-strong bg-surface px-1.5 py-0.5 font-mono text-xs text-ink-muted">
              Esc
            </kbd>{' '}
            para cerrar
          </span>
          <Button variant="secondary" size="sm" disabled={isSubmitting} onClick={onClose}>
            Cerrar
          </Button>
        </footer>
      </aside>
    </div>
  );
}
