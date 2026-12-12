import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import {
  ANOMALY_STATUS_LABELS,
  MAX_RESOLUTION_NOTE_LENGTH,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type {
  AnomalyStatus,
  TransitionAnomalyInput,
} from '@/modules/reconciliation/domain/reconciliation.types';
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
  const [targetStatus, setTargetStatus] = useState<AnomalyStatus | undefined>(
    () => allowedTransitions[0],
  );
  const [resolutionNote, setResolutionNote] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || !targetStatus) {
      return;
    }
    onSubmit({
      id: anomalyId,
      targetStatus,
      resolutionNote,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-md border border-hairline p-4">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Registrar transición de estado
        </h3>
        <p className="mt-0.5 text-xs text-ink-subtle">
          El cambio se confirma únicamente tras validación del servidor.
        </p>
      </div>

      <fieldset className="space-y-1.5" disabled={isSubmitting}>
        <legend className="text-xs font-medium text-ink">Estado destino</legend>
        <div className="flex flex-wrap gap-2">
          {allowedTransitions.map((status) => {
            const isActive = targetStatus === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setTargetStatus(status)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-hairline-strong bg-surface text-ink-muted hover:bg-surface-subtle hover:text-ink'
                }`}
              >
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ANOMALY_STATUS_LABELS[status]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label htmlFor="resolution-note" className="text-xs font-medium text-ink">
            Nota de auditoría / resolución
          </label>
          <span className="font-mono text-[11px] tabular-nums text-ink-subtle">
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
          className="w-full resize-y rounded-md border border-hairline-strong bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/30 disabled:bg-surface-subtle disabled:text-ink-muted"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-status-danger-border bg-status-danger-bg px-3 py-2 text-xs text-status-danger-fg"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">{error.title}</p>
            <p className="mt-0.5">{error.detail}</p>
          </div>
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="md"
        disabled={isSubmitting || !targetStatus}
        className="w-full"
      >
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        <span>
          {isSubmitting
            ? 'Confirmando transición...'
            : targetStatus
              ? `Confirmar pase a ${ANOMALY_STATUS_LABELS[targetStatus]}`
              : 'Confirmar transición'}
        </span>
      </Button>
    </form>
  );
}
