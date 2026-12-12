import { ArrowLeft, Download, FileSpreadsheet, FileUp, Loader2, Upload, X } from 'lucide-react';
import { type ChangeEvent, type DragEvent, type FormEvent, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { UploadFeedbackBanner } from '@/modules/uploads/components/UploadFeedbackBanner';
import {
  buildCsvTemplateContent,
  CSV_TEMPLATE_FILENAME,
  DEFAULT_TENANT_ID,
  formatFileSize,
  formatRowCount,
  SOURCE_TYPE_OPTIONS,
} from '@/modules/uploads/domain/uploads.rules';
import type { IngestionBatch, SourceType } from '@/modules/uploads/domain/uploads.types';
import { useUploadCsv } from '@/modules/uploads/hooks/useUploadCsv';
import { Button } from '@/shared/ui/Button';
import { PageHeader } from '@/shared/ui/PageHeader';
import { useToast } from '@/shared/ui/ToastProvider';

function triggerCsvTemplateDownload(): void {
  const blob = new Blob([buildCsvTemplateContent()], { type: 'text/csv;charset=utf-8;' });
  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = CSV_TEMPLATE_FILENAME;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(objectUrl);
}

export function NewUploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const tenantId = user?.tenantId || DEFAULT_TENANT_ID;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleUploaded = (batch: IngestionBatch) => {
    const failedNote =
      batch.failedRows > 0 ? ` (${formatRowCount(batch.failedRows)} con observaciones)` : '';
    toast.show(
      `Lote #${batch.id} importado: ${formatRowCount(batch.processedRows)} / ${formatRowCount(batch.totalRows)} filas procesadas${failedNote}.`,
      { title: 'Importación completada' },
    );
    navigate('/uploads', { replace: true });
  };

  const upload = useUploadCsv({ tenantId, onUploaded: handleUploaded });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    upload.submitUpload();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    upload.selectFile(event.target.files?.[0] ?? null);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (!upload.isUploading) {
      upload.selectFile(event.dataTransfer.files?.[0] ?? null);
    }
  };

  const dropzoneClasses = isDragging
    ? 'border-brand bg-brand-soft/50'
    : upload.selectedFile
      ? 'border-hairline-strong bg-surface-subtle/80'
      : 'border-hairline-strong bg-canvas/65 hover:border-brand/60 hover:bg-surface-subtle/60';

  return (
    <div className="space-y-5">
      <div>
        <Button
          variant="ghost"
          size="sm"
          disabled={upload.isUploading}
          onClick={() => navigate('/uploads')}
          className="-ml-2.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Volver a Cargas CSV</span>
        </Button>
      </div>

      <PageHeader
        title="Importar archivo CSV"
        subtitle="Elegí el origen contable y adjuntá el archivo para validar e incorporar un nuevo lote."
      />

      <div className="mx-auto w-full max-w-2xl">
        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-md border border-hairline bg-surface"
        >
          <div className="space-y-5 p-6">
            <div>
              <label
                htmlFor="upload-source-type"
                className="mb-1.5 block text-xs font-medium text-ink"
              >
                Origen del archivo
              </label>
              <select
                id="upload-source-type"
                value={upload.sourceType}
                disabled={upload.isUploading}
                onChange={(event) => upload.setSourceType(event.target.value as SourceType)}
                className="w-full rounded border border-hairline-strong bg-surface px-3 py-2 text-sm text-ink transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35 disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted"
              >
                {SOURCE_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-ink">Archivo CSV</span>
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!upload.isUploading) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded border border-dashed px-5 py-8 transition-colors ${dropzoneClasses}`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  disabled={upload.isUploading}
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Seleccionar archivo CSV"
                />
                {upload.selectedFile ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-hairline bg-surface text-brand">
                        <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-medium text-ink"
                          title={upload.selectedFile.name}
                        >
                          {upload.selectedFile.name}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-ink-muted">
                          {formatFileSize(upload.selectedFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={upload.isUploading}
                      onClick={() => upload.selectFile(null)}
                      aria-label="Quitar archivo seleccionado"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-2 text-center">
                    <FileUp className="h-5 w-5 text-ink-muted" aria-hidden="true" />
                    <p className="text-sm leading-relaxed text-ink-muted">
                      Arrastrá un archivo <span className="font-mono text-ink">.csv</span> o{' '}
                      <button
                        type="button"
                        disabled={upload.isUploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded font-medium text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        buscalo en tu equipo
                      </button>
                    </p>
                  </div>
                )}
              </div>
            </div>

            <UploadFeedbackBanner
              validationError={upload.validationError}
              uploadError={upload.uploadError}
              uploadedBatch={null}
            />

            <div className="flex flex-col gap-2.5 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm leading-relaxed text-ink-muted">
                Respetá el formato estándar de comprobantes (CUIT, fecha, importe, moneda,
                comprobante y descripción).
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={upload.isUploading}
                onClick={triggerCsvTemplateDownload}
                className="shrink-0 self-start sm:self-auto"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Descargar plantilla CSV</span>
              </Button>
            </div>
          </div>

          <footer className="flex items-center justify-between gap-3 border-t border-hairline bg-surface-subtle/75 px-6 py-3.5">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={upload.isUploading}
              onClick={() => navigate('/uploads')}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={upload.isUploading || !upload.selectedFile}
            >
              {upload.isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Procesando archivo...</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Confirmar importación</span>
                </>
              )}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
}
