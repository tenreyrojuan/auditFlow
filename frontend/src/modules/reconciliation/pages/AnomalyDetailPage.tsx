import { AlertTriangle, ArrowLeft, Lock, ShieldAlert } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { AnomalyLifecycleStepper } from '@/modules/reconciliation/components/AnomalyLifecycleStepper';
import { AnomalyTransitionForm } from '@/modules/reconciliation/components/AnomalyTransitionForm';
import {
  ANOMALY_SEVERITY_LABELS,
  ANOMALY_SEVERITY_TONES,
  ANOMALY_STATUS_LABELS,
  formatCuit,
  formatCurrencyArs,
  formatIsoLocalDate,
  formatUtcToBaDateTime,
  getAllowedTransitions,
  getAnomalyPrimaryAmount,
  requiresSupervisorToClose,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type { ReconciliationAnomaly } from '@/modules/reconciliation/domain/reconciliation.types';
import { useAnomalyDetail } from '@/modules/reconciliation/hooks/useAnomalyDetail';
import { useTransitionAnomaly } from '@/modules/reconciliation/hooks/useTransitionAnomaly';
import { formatRuleCode, humanizeBackendText } from '@/shared/domain/domainLabels';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { StatusBadge } from '@/shared/ui/StatusBadge';
import { useToast } from '@/shared/ui/ToastProvider';

interface AnomalyLocationState {
  anomaly?: ReconciliationAnomaly;
}

function extractStateAnomaly(state: unknown): ReconciliationAnomaly | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }
  const candidate = (state as AnomalyLocationState).anomaly;
  if (candidate && typeof candidate.id === 'number') {
    return candidate;
  }
  return null;
}

export function AnomalyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const stateAnomaly = extractStateAnomaly(location.state);
  const { anomaly, isLoading, isError, error, setUpdatedAnomaly } = useAnomalyDetail({
    idParam: id,
    stateAnomaly,
    tenantId: user?.tenantId,
  });

  const transitionMutation = useTransitionAnomaly({
    onSuccess: (updated) => {
      setUpdatedAnomaly(updated);
      toast.show(
        `Anomalía #${updated.id} actualizada a ${ANOMALY_STATUS_LABELS[updated.status]}.`,
        { title: 'Estado actualizado' },
      );
    },
  });

  const backButton = (
    <div>
      <Button
        variant="ghost"
        size="sm"
        disabled={transitionMutation.isPending}
        onClick={() => navigate('/reconciliation')}
        className="-ml-2.5"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Volver a Conciliación</span>
      </Button>
    </div>
  );

  if (isLoading) {
    return (
      <div className="space-y-5" aria-busy="true">
        {backButton}
        <div className="space-y-2 border-b border-hairline pb-4">
          <div className="h-7 w-72 animate-pulse rounded bg-hairline/70" />
          <div className="h-4 w-96 animate-pulse rounded bg-hairline/50" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px]">
          <div className="space-y-4">
            <div className="h-16 animate-pulse rounded-md border border-hairline bg-surface" />
            <div className="h-40 animate-pulse rounded-md border border-hairline bg-surface" />
            <div className="h-48 animate-pulse rounded-md border border-hairline bg-surface" />
          </div>
          <div className="h-64 animate-pulse rounded-md border border-hairline bg-surface" />
        </div>
      </div>
    );
  }

  if (!anomaly) {
    return (
      <div className="space-y-5">
        {backButton}
        <section
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-md border border-hairline bg-surface px-6 py-14 text-center"
        >
          <AlertTriangle className="h-6 w-6 text-status-warn-fg" aria-hidden="true" />
          <div className="max-w-md space-y-1">
            <h1 className="text-base font-semibold text-ink">
              {isError ? (error?.title ?? 'No se pudo cargar la anomalía') : 'Anomalía no encontrada'}
            </h1>
            <p className="text-sm text-ink-muted">
              {isError && error?.detail
                ? humanizeBackendText(error.detail)
                : 'No encontramos el registro solicitado en la vista actual. Volvé al listado para seleccionarlo nuevamente.'}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/reconciliation')}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Volver al listado</span>
          </Button>
        </section>
      </div>
    );
  }

  const userRole = user?.role ?? 'ANALYST';
  const allowedTransitions = getAllowedTransitions(anomaly.status, userRole);
  const blockedByRole = requiresSupervisorToClose(anomaly.status, userRole);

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
    <div className="space-y-5">
      {backButton}

      <PageHeader
        title={readableRuleTitle}
        meta={
          <span className="font-mono text-sm font-semibold tabular-nums text-ink-muted">
            #{anomaly.id}
          </span>
        }
        subtitle="Detalle contable del desvío y gestión controlada de transiciones de estado."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_400px] lg:items-start">
        <div className="min-w-0 space-y-5">
          <AnomalyLifecycleStepper status={anomaly.status} />

          <section className="overflow-hidden rounded-md border border-hairline bg-surface">
            <div className="border-b border-hairline bg-surface-subtle/60 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Variación detectada
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums text-ink">
                {formatCurrencyArs(heroVariance)}
              </p>
            </div>
            <dl className="grid grid-cols-2 divide-x divide-hairline">
              <div className="px-5 py-3.5">
                <dt className="text-xs text-ink-muted">Importe esperado</dt>
                <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-ink">
                  {formatCurrencyArs(anomaly.expectedAmount)}
                </dd>
              </div>
              <div className="px-5 py-3.5">
                <dt className="text-xs text-ink-muted">Importe registrado</dt>
                <dd className="mt-0.5 font-mono text-sm font-medium tabular-nums text-ink">
                  {formatCurrencyArs(anomaly.actualAmount)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-md border border-hairline bg-surface px-5 py-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Descripción del desvío
            </h2>
            <p className="mt-2 break-words text-sm leading-relaxed text-ink">
              {readableDescription}
            </p>
          </section>

          <dl className="grid grid-cols-1 overflow-hidden rounded-md border border-hairline bg-surface sm:grid-cols-2">
            <div className="border-b border-hairline px-5 py-3.5 sm:border-r">
              <dt className="text-xs text-ink-muted">Prioridad</dt>
              <dd className="mt-1">
                <StatusBadge
                  label={ANOMALY_SEVERITY_LABELS[anomaly.severity]}
                  tone={ANOMALY_SEVERITY_TONES[anomaly.severity]}
                />
              </dd>
            </div>
            <div className="border-b border-hairline px-5 py-3.5">
              <dt className="text-xs text-ink-muted">CUIT</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {formatCuit(anomaly.cuit)}
              </dd>
            </div>
            <div className="border-b border-hairline px-5 py-3.5 sm:border-r">
              <dt className="text-xs text-ink-muted">Fecha comprobante</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {formatIsoLocalDate(anomaly.issueDate)}
              </dd>
            </div>
            <div className="border-b border-hairline px-5 py-3.5">
              <dt className="text-xs text-ink-muted">Comprobantes vinculados</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {linkedRecords || '-'}
              </dd>
            </div>
            <div className="border-b border-hairline px-5 py-3.5 sm:border-r sm:border-b-0">
              <dt className="text-xs text-ink-muted">Detectada</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {formatUtcToBaDateTime(anomaly.createdAt)}
              </dd>
            </div>
            <div className="px-5 py-3.5">
              <dt className="text-xs text-ink-muted">Resuelta</dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink-muted">
                {formatUtcToBaDateTime(anomaly.resolvedAt)}
              </dd>
            </div>
          </dl>

          {readableResolutionNotes && (
            <section className="rounded-md border border-hairline bg-surface px-5 py-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Nota de resolución vigente
              </h2>
              <p className="mt-2 break-words whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {readableResolutionNotes}
              </p>
            </section>
          )}
        </div>

        <aside aria-label="Acción contable" className="space-y-4 lg:sticky lg:top-20">
          {anomaly.status === 'CLOSED' && (
            <div className="flex items-start gap-2.5 rounded-md border border-status-closed-border bg-status-closed-bg px-4 py-3.5 text-sm text-status-closed-fg">
              <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">Anomalía cerrada e inmutable</p>
                <p className="mt-1 text-xs leading-relaxed">
                  El cierre definitivo quedó registrado en auditoría y no admite modificaciones.
                </p>
              </div>
            </div>
          )}

          {blockedByRole && (
            <div className="flex items-start gap-2.5 rounded-md border border-status-warn-border bg-status-warn-bg px-4 py-3.5 text-sm text-status-warn-fg">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">
                  El cierre definitivo requiere rol Supervisor o Administrador
                </p>
                <p className="mt-1 text-xs leading-relaxed">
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
              isSubmitting={transitionMutation.isPending}
              error={transitionMutation.error}
              onSubmit={transitionMutation.transition}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
