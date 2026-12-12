import { AlertCircle, Loader2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import {
  ANOMALY_STATUS_LABELS,
  getSingleTransitionTitle,
  MAX_RESOLUTION_NOTE_LENGTH,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type {
  AnomalyStatus,
  TransitionAnomalyInput,
} from '@/modules/reconciliation/domain/reconciliation.types';
import { humanizeBackendText } from '@/shared/domain/domainLabels';
import type { ApiError } from '@/shared/types/problemDetail';
import { Button } from '@/shared/ui/Button';

export interface AnomalyTransitionFormProps {
  anomalyId: number;
  allowedTransitions: readonly AnomalyStatus[];
  isSubmitting: boolean;
  error: ApiError | null;
  onSubmit: (input: TransitionAnomalyInput) => void;
}

export function AnomalyTransitionForm({
  anomalyId,
  allowedTransitions,
  isSubmitting,
  error,
  onSubmit,
}: AnomalyTransitionFormProps) {
  const isSingleTransition = allowedTransitions.length === 1;
  const singleTarget = isSingleTransition ? allowedTransitions[0] : undefined;

  const [selectedStatus, setSelectedStatus] = useState<AnomalyStatus | undefined>(
    () => allowedTransitions[0],
  );
  const [resolutionNote, setResolutionNote] = useState('');

  const effectiveTargetStatus = singleTarget ?? selectedStatus;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || !effectiveTargetStatus) {
      return;
    }
    onSubmit({
      id: anomalyId,
      targetStatus: effectiveTargetStatus,
      resolutionNote,
    });
  };

  const formHeading = singleTarget
    ? getSingleTransitionTitle(singleTarget)
    : 'Registrar resolución';

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3.5 rounded-md border border-hairline bg-surface p-5"
    >
      <div>
        <h3 className="text-sm font-semibold tracking-tight text-ink">{formHeading}</h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          El cambio de estado queda asentado de forma definitiva en auditoría al confirmarse.
        </p>
      </div>

      {!isSingleTransition && allowedTransitions.length > 1 && (
        <fieldset className="space-y-1.5" disabled={isSubmitting}>
          <legend className="text-xs font-medium text-ink">Estado destino</legend>
          <div className="grid grid-cols-2 gap-1 rounded border border-hairline-strong bg-surface-subtle p-1">
            {allowedTransitions.map((status) => {
              const isActive = effectiveTargetStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedStatus(status)}
                  className={`inline-flex items-center justify-center whitespace-nowrap rounded-[3px] px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 disabled:cursor-not-allowed disabled:opacity-50 ${
                    isActive
                      ? 'bg-surface text-brand ring-1 ring-hairline-strong'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{ANOMALY_STATUS_LABELS[status]}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="resolution-note" className="text-xs font-medium text-ink">
            Nota de auditoría / resolución
          </label>
          <span className="font-mono text-xs tabular-nums text-ink-subtle">
            {resolutionNote.length}/{MAX_RESOLUTION_NOTE_LENGTH}
          </span>
        </div>
        <textarea
          id="resolution-note"
          rows={3}
          maxLength={MAX_RESOLUTION_NOTE_LENGTH}
          disabled={isSubmitting}
          value={resolutionNote}
          onChange={(event) => setResolutionNote(event.target.value)}
          placeholder="Documentá el motivo, comprobante respaldatorio o ajuste verificado..."
          className="w-full resize-y rounded border border-hairline-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded border border-status-danger-border bg-status-danger-bg px-3 py-2.5 text-sm text-status-danger-fg"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">{error.title}</p>
            <p className="mt-0.5 text-xs">{humanizeBackendText(error.detail)}</p>
          </div>
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="md"
        disabled={isSubmitting || !effectiveTargetStatus}
        className="w-full"
      >
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        <span>
          {isSubmitting
            ? 'Confirmando transición...'
            : effectiveTargetStatus
              ? `Confirmar pase a ${ANOMALY_STATUS_LABELS[effectiveTargetStatus]}`
              : 'Confirmar transición'}
        </span>
      </Button>
    </form>
  );
}
