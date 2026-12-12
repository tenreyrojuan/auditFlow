import { Lock, X } from 'lucide-react';
import { useEffect } from 'react';
import { AuditPayloadBlock } from '@/modules/audit/components/AuditPayloadBlock';
import { AuditStateTransition } from '@/modules/audit/components/AuditStateTransition';
import {
  formatAuditTimestamp,
  getActorRoleLabel,
  getAuditActionLabel,
  getAuditActionTone,
  getAuditEntityTypeLabel,
} from '@/modules/audit/domain/audit.rules';
import type { AuditLogEntry } from '@/modules/audit/domain/audit.types';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface AuditEventDrawerProps {
  event: AuditLogEntry | null;
  onClose: () => void;
}

export function AuditEventDrawer({ event, onClose }: AuditEventDrawerProps) {
  useEffect(() => {
    if (!event) return;
    const handleKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const hasStates = Boolean(event.previousState?.trim() || event.newState?.trim());

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="audit-drawer-title">
      <button type="button" aria-label="Cerrar panel de inspección" onClick={onClose} className="fixed inset-0 bg-ink/25" />

      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-hairline bg-surface">
        <header className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="audit-drawer-title" className="text-base font-semibold tracking-tight text-ink">
                Inspección de evento
              </h2>
              <span className="font-mono text-xs tabular-nums text-ink-muted">#{event.id}</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md border border-hairline-strong bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted">
              <Lock className="h-3 w-3 text-brand" aria-hidden="true" />
              Solo lectura · Registro inmutable
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <dl className="grid grid-cols-1 gap-4 rounded-md border border-hairline bg-surface-subtle/50 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium text-ink-subtle uppercase">Fecha y hora (AR)</dt>
              <dd className="mt-1 font-mono text-xs tabular-nums text-ink">{formatAuditTimestamp(event.occurredAt)}</dd>
              <dd className="mt-0.5 font-mono text-[11px] tabular-nums text-ink-subtle">UTC: {event.occurredAt}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-subtle uppercase">Acción</dt>
              <dd className="mt-1 flex flex-col items-start gap-1">
                <StatusBadge label={getAuditActionLabel(event.action)} tone={getAuditActionTone(event.action)} />
                <span className="font-mono text-[11px] text-ink-subtle">{event.action}</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-subtle uppercase">Entidad</dt>
              <dd className="mt-1 text-xs font-medium text-ink">
                {getAuditEntityTypeLabel(event.entityType)}{' '}
                {event.entityId !== null && <span className="font-mono tabular-nums text-ink-muted">#{event.entityId}</span>}
              </dd>
              <dd className="mt-0.5 font-mono text-[11px] text-ink-subtle">{event.entityType}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-ink-subtle uppercase">Actor</dt>
              <dd className="mt-1 font-mono text-xs tabular-nums text-ink">
                {event.actorUserId !== null ? `USR-${event.actorUserId}` : 'SYSTEM'}
              </dd>
              <dd className="mt-0.5 text-xs text-ink-muted">
                {getActorRoleLabel(event.actorRole)}
                {event.actorRole ? <span className="ml-1.5 font-mono text-[11px] text-ink-subtle">({event.actorRole})</span> : null}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[11px] font-medium text-ink-subtle uppercase">Espacio de trabajo</dt>
              <dd className="mt-1 font-mono text-xs tabular-nums text-ink">{event.tenantId}</dd>
            </div>
          </dl>

          {hasStates && (
            <section className="space-y-2 rounded-md border border-hairline bg-surface p-4">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Transición de estado</h3>
              <AuditStateTransition previousState={event.previousState} newState={event.newState} showRawCodes />
            </section>
          )}

          {event.reason?.trim() && (
            <section className="space-y-1.5 rounded-md border border-hairline bg-surface p-4">
              <h3 className="text-xs font-semibold tracking-wide text-ink-muted uppercase">Motivo registrado</h3>
              <p className="text-sm text-ink">{event.reason}</p>
            </section>
          )}

          <AuditPayloadBlock eventId={event.id} rawPayload={event.metadataJson} />
        </div>
      </aside>
    </div>
  );
}
