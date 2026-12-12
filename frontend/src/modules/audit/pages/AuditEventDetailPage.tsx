import { AlertTriangle, ArrowLeft, Lock } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { AuditPayloadBlock } from '@/modules/audit/components/AuditPayloadBlock';
import { AuditStateTransition } from '@/modules/audit/components/AuditStateTransition';
import {
  formatAuditTimestamp,
  getActorRoleLabel,
  getAuditActionTone,
} from '@/modules/audit/domain/audit.rules';
import type { AuditLogEntry } from '@/modules/audit/domain/audit.types';
import { useAuditEventDetail } from '@/modules/audit/hooks/useAuditEventDetail';
import {
  formatActorDisplay,
  formatAuditAction,
  formatEntityType,
  humanizeBackendText,
} from '@/shared/domain/domainLabels';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { StatusBadge } from '@/shared/ui/StatusBadge';

interface AuditEventLocationState {
  event?: AuditLogEntry;
}

function extractStateEvent(state: unknown): AuditLogEntry | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }
  const candidate = (state as AuditEventLocationState).event;
  if (candidate && typeof candidate.id === 'number') {
    return candidate;
  }
  return null;
}

export function AuditEventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const stateEvent = extractStateEvent(location.state);
  const { event, isLoading, isError, error } = useAuditEventDetail({
    idParam: id,
    stateEvent,
    tenantId: user?.tenantId ?? '',
  });

  const backButton = (
    <div>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/audit')}
        className="-ml-2.5"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Volver a Auditoría</span>
      </Button>
    </div>
  );

  if (isLoading) {
    return (
      <div className="space-y-5" aria-busy="true">
        {backButton}
        <div className="space-y-2 border-b border-hairline pb-4">
          <div className="h-7 w-64 animate-pulse rounded bg-hairline/70" />
          <div className="h-4 w-96 animate-pulse rounded bg-hairline/50" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div className="space-y-4">
            <div className="h-52 animate-pulse rounded-md border border-hairline bg-surface" />
            <div className="h-24 animate-pulse rounded-md border border-hairline bg-surface" />
          </div>
          <div className="h-72 animate-pulse rounded-md border border-hairline bg-surface" />
        </div>
      </div>
    );
  }

  if (!event) {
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
              {isError ? (error?.title ?? 'No se pudo cargar el evento') : 'Evento no encontrado'}
            </h1>
            <p className="text-sm text-ink-muted">
              {isError && error?.detail
                ? humanizeBackendText(error.detail)
                : 'No encontramos el registro de auditoría solicitado. Volvé al listado para seleccionarlo nuevamente.'}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/audit')}>
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Volver al listado</span>
          </Button>
        </section>
      </div>
    );
  }

  const hasStates = Boolean(event.previousState?.trim() || event.newState?.trim());
  const actor = formatActorDisplay({
    actorName: event.actorName,
    actorEmail: event.actorEmail,
    actorUserId: event.actorUserId,
  });
  const readableReason = event.reason?.trim() ? humanizeBackendText(event.reason) : null;
  const actionTone = getAuditActionTone(event.action);

  return (
    <div className="space-y-5">
      {backButton}

      <PageHeader
        title="Inspección de evento"
        meta={
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-semibold tabular-nums text-ink-muted">
              #{event.id}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
              <Lock className="h-3.5 w-3.5 text-brand-accent" aria-hidden="true" />
              <span>Solo lectura, registro inmutable</span>
            </span>
          </div>
        }
        subtitle="Detalle completo del asiento inmutable registrado en la bitácora de auditoría."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start">
        <div className="min-w-0 space-y-5">
          <dl className="grid grid-cols-1 gap-4 rounded-md border border-hairline bg-surface p-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Fecha y hora
              </dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {formatAuditTimestamp(event.occurredAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Acción
              </dt>
              <dd className="mt-1.5 flex items-start">
                <StatusBadge label={formatAuditAction(event.action)} tone={actionTone} />
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Registro
              </dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                {formatEntityType(event.entityType)}{' '}
                {event.entityId !== null && (
                  <span className="font-mono tabular-nums text-ink-muted">#{event.entityId}</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Responsable
              </dt>
              <dd className="mt-1 text-sm text-ink">
                {actor.userId ? (
                  <span className="font-medium">
                    Usuario{' '}
                    <span className="font-mono tabular-nums text-ink-muted">#{actor.userId}</span>
                  </span>
                ) : (
                  <span className={actor.isEmail ? 'font-mono' : 'font-medium'}>{actor.label}</span>
                )}
              </dd>
              <dd className="mt-0.5 text-xs text-ink-muted">{getActorRoleLabel(event.actorRole)}</dd>
            </div>
            <div className="min-w-0 border-t border-hairline pt-4 sm:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Espacio de trabajo
              </dt>
              <dd
                className="mt-1 truncate font-mono text-sm tabular-nums text-ink"
                title={event.tenantId}
              >
                {event.tenantId}
              </dd>
            </div>
          </dl>

          {hasStates && (
            <section className="space-y-2.5 rounded-md border border-hairline bg-surface p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Transición de estado
              </h2>
              <AuditStateTransition previousState={event.previousState} newState={event.newState} />
            </section>
          )}

          {readableReason && (
            <section className="space-y-2 rounded-md border border-hairline bg-surface p-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Motivo registrado
              </h2>
              <p className="break-words whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {readableReason}
              </p>
            </section>
          )}
        </div>

        <div className="min-w-0 rounded-md border border-hairline bg-surface p-5">
          <AuditPayloadBlock eventId={event.id} rawPayload={event.metadataJson} />
        </div>
      </div>
    </div>
  );
}
