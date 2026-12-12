import { Lock, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { AuditPayloadBlock } from '@/modules/audit/components/AuditPayloadBlock';
import { AuditStateTransition } from '@/modules/audit/components/AuditStateTransition';
import {
  formatAuditTimestamp,
  getActorRoleLabel,
  getAuditActionTone,
} from '@/modules/audit/domain/audit.rules';
import type { AuditLogEntry } from '@/modules/audit/domain/audit.types';
import {
  formatActorDisplay,
  formatAuditAction,
  formatEntityType,
  humanizeBackendText,
} from '@/shared/domain/domainLabels';
import { Button } from '@/shared/ui/Button';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface AuditEventDrawerProps {
  event: AuditLogEntry | null;
  onClose: () => void;
}

export function AuditEventDrawer({ event, onClose }: AuditEventDrawerProps) {
  const panelRef = useRef<HTMLElement>(null);

  const isOpen = event !== null;

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!event) return null;

  const hasStates = Boolean(event.previousState?.trim() || event.newState?.trim());
  const actor = formatActorDisplay({
    actorName: event.actorName,
    actorEmail: event.actorEmail,
    actorUserId: event.actorUserId,
  });
  const readableReason = event.reason?.trim() ? humanizeBackendText(event.reason) : null;
  const actionTone = getAuditActionTone(event.action);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-drawer-title"
    >
      <button
        type="button"
        aria-label="Cerrar panel de inspección"
        onClick={onClose}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[1px]"
      />

      <aside
        ref={panelRef}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-hairline-strong bg-surface shadow-[-12px_0_32px_-8px_oklch(0.205_0.015_252/0.18)] focus:outline-none"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-hairline bg-surface-subtle/75 px-5 py-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="audit-drawer-title" className="text-base font-semibold tracking-tight text-ink">
                Inspección de evento
              </h2>
              <span className="font-mono text-xs tabular-nums text-ink-muted">#{event.id}</span>
            </div>
            <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <Lock className="h-3 w-3 text-brand-accent" aria-hidden="true" />
              <span>Solo lectura, registro inmutable</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-transparent text-ink-muted transition-colors hover:border-hairline hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4">
          <dl className="grid grid-cols-1 gap-4 rounded-md border border-hairline bg-surface-subtle/60 p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Fecha y hora (ART)
              </dt>
              <dd className="mt-1 font-mono text-sm tabular-nums text-ink">
                {formatAuditTimestamp(event.occurredAt)}
              </dd>
              <dd className="mt-0.5 font-mono text-xs tabular-nums text-ink-subtle">
                UTC: {event.occurredAt}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Acción
              </dt>
              <dd className="mt-1.5 flex items-start">
                <StatusBadge
                  label={formatAuditAction(event.action)}
                  tone={actionTone}
                />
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
            <div className="min-w-0 sm:col-span-2">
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
            <section className="space-y-2 rounded-md border border-hairline bg-surface p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Transición de estado
              </h3>
              <AuditStateTransition previousState={event.previousState} newState={event.newState} />
            </section>
          )}

          {readableReason && (
            <section className="space-y-1.5 rounded-md border border-hairline bg-surface p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Motivo registrado
              </h3>
              <p className="break-words whitespace-pre-wrap text-sm text-ink">{readableReason}</p>
            </section>
          )}

          <AuditPayloadBlock eventId={event.id} rawPayload={event.metadataJson} />
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-hairline bg-surface-subtle/75 px-5 py-3">
          <span className="text-xs text-ink-subtle">
            Presioná{' '}
            <kbd className="rounded border border-hairline-strong bg-surface px-1.5 py-0.5 font-mono text-xs text-ink-muted">
              Esc
            </kbd>{' '}
            para cerrar
          </span>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cerrar
          </Button>
        </footer>
      </aside>
    </div>
  );
}
