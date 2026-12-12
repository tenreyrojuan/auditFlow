import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { formatRowCount } from '@/modules/uploads/domain/uploads.rules';
import type { IngestionBatch, UploadErrorInfo } from '@/modules/uploads/domain/uploads.types';
import { humanizeBackendText } from '@/shared/domain/domainLabels';

export interface UploadFeedbackBannerProps {
  validationError: string | null;
  uploadError: UploadErrorInfo | null;
  uploadedBatch: IngestionBatch | null;
}

export function UploadFeedbackBanner({
  validationError,
  uploadError,
  uploadedBatch,
}: UploadFeedbackBannerProps) {
  if (validationError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded border border-status-danger-border bg-status-danger-bg px-3 py-2.5 text-sm text-status-danger-fg"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{validationError}</span>
      </div>
    );
  }

  if (uploadError) {
    const isDuplicate = uploadError.kind === 'duplicate';
    return (
      <div
        role="alert"
        className={`flex items-start gap-2.5 rounded border px-3 py-2.5 text-sm ${
          isDuplicate
            ? 'border-status-warn-border bg-status-warn-bg text-status-warn-fg'
            : 'border-status-danger-border bg-status-danger-bg text-status-danger-fg'
        }`}
      >
        {isDuplicate ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <div className="min-w-0 space-y-0.5 break-words">
          <p className="font-semibold">{uploadError.title}</p>
          <p>{humanizeBackendText(uploadError.detail)}</p>
        </div>
      </div>
    );
  }

  if (uploadedBatch) {
    return (
      <div
        role="status"
        className="flex items-start gap-2.5 rounded border border-status-ok-border bg-status-ok-bg px-3 py-2.5 text-sm text-status-ok-fg"
      >
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-0.5 break-words">
          <p className="font-semibold">
            Lote <span className="font-mono tabular-nums">#{uploadedBatch.id}</span> importado
          </p>
          <p>
            {uploadedBatch.originalFilename}:{' '}
            <span className="font-mono tabular-nums">
              {formatRowCount(uploadedBatch.processedRows)} / {formatRowCount(uploadedBatch.totalRows)}
            </span>{' '}
            filas procesadas
            {uploadedBatch.failedRows > 0 && (
              <>
                {' '}
                (
                <span className="font-mono tabular-nums">
                  {formatRowCount(uploadedBatch.failedRows)}
                </span>{' '}
                con observaciones)
              </>
            )}
            .
          </p>
        </div>
      </div>
    );
  }

  return null;
}
