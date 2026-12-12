import { Download, FileSpreadsheet, FileUp, Loader2, Upload, X } from 'lucide-react';
import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { UploadFeedbackBanner } from '@/modules/uploads/components/UploadFeedbackBanner';
import {
  buildCsvTemplateContent,
  CSV_TEMPLATE_FILENAME,
  formatFileSize,
  SOURCE_TYPE_OPTIONS,
} from '@/modules/uploads/domain/uploads.rules';
import type {
  IngestionBatch,
  SourceType,
  UploadErrorInfo,
} from '@/modules/uploads/domain/uploads.types';
import { Button } from '@/shared/ui/Button';

export interface UploadCsvDrawerProps {
  isOpen: boolean;
  sourceType: SourceType;
  selectedFile: File | null;
  validationError: string | null;
  isUploading: boolean;
  uploadedBatch: IngestionBatch | null;
  uploadError: UploadErrorInfo | null;
  onSourceTypeChange: (sourceType: SourceType) => void;
  onFileSelect: (file: File | null) => void;
  onSubmit: () => void;
  onClose: () => void;
}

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

export function UploadCsvDrawer({
  isOpen,
  sourceType,
  selectedFile,
  validationError,
  isUploading,
  uploadedBatch,
  uploadError,
  onSourceTypeChange,
  onFileSelect,
  onSubmit,
  onClose,
}: UploadCsvDrawerProps) {
  const panelRef = useRef<HTMLElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isUploading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isUploading, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    onFileSelect(event.target.files?.[0] ?? null);
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (!isUploading) {
      onFileSelect(event.dataTransfer.files?.[0] ?? null);
    }
  };

  const dropzoneClasses = isDragging
    ? 'border-brand bg-brand-soft/50'
    : selectedFile
      ? 'border-hairline-strong bg-surface-subtle/80'
      : 'border-hairline-strong bg-canvas/65 hover:border-brand/60 hover:bg-surface-subtle/60';

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-csv-drawer-title"
    >
      <button
        type="button"
        aria-label="Cerrar panel de importación"
        disabled={isUploading}
        onClick={onClose}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[1px] disabled:cursor-not-allowed"
      />

      <aside
        ref={panelRef}
        tabIndex={-1}
        className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-hairline-strong bg-surface shadow-[-12px_0_32px_-8px_oklch(0.205_0.015_252/0.18)] focus:outline-none"
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-hairline bg-surface-subtle/75 px-5 py-4">
          <div className="min-w-0 space-y-1">
            <h2
              id="upload-csv-drawer-title"
              className="text-base font-semibold tracking-tight text-ink"
            >
              Importar CSV
            </h2>
            <p className="text-xs text-ink-muted">
              Elegí el origen contable y adjuntá el archivo para validar e incorporar el lote.
            </p>
          </div>

          <button
            type="button"
            disabled={isUploading}
            onClick={onClose}
            aria-label="Cerrar panel de importación"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-transparent text-ink-muted transition-colors hover:border-hairline hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
            <div>
              <label
                htmlFor="drawer-upload-source-type"
                className="mb-1.5 block text-xs font-medium text-ink"
              >
                Origen del archivo
              </label>
              <select
                id="drawer-upload-source-type"
                value={sourceType}
                disabled={isUploading}
                onChange={(event) => onSourceTypeChange(event.target.value as SourceType)}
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
                  if (!isUploading) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded border border-dashed px-4 py-6 transition-colors ${dropzoneClasses}`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  disabled={isUploading}
                  onChange={handleFileChange}
                  className="sr-only"
                  aria-label="Seleccionar archivo CSV"
                />
                {selectedFile ? (
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-hairline bg-surface text-brand">
                        <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className="truncate text-sm font-medium text-ink"
                          title={selectedFile.name}
                        >
                          {selectedFile.name}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-ink-muted">
                          {formatFileSize(selectedFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => onFileSelect(null)}
                      aria-label="Quitar archivo seleccionado"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-1.5 text-center">
                    <FileUp className="h-5 w-5 text-ink-muted" aria-hidden="true" />
                    <p className="text-sm leading-relaxed text-ink-muted">
                      Arrastrá un archivo <span className="font-mono text-ink">.csv</span> o{' '}
                      <button
                        type="button"
                        disabled={isUploading}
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
              validationError={validationError}
              uploadError={uploadError}
              uploadedBatch={uploadedBatch}
            />

            <div className="space-y-2.5 border-t border-hairline pt-4">
              <p className="text-sm leading-relaxed text-ink-muted">
                El archivo debe respetar el formato estándar de comprobantes (CUIT, fecha, importe,
                moneda, comprobante y descripción).
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isUploading}
                onClick={triggerCsvTemplateDownload}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Descargar plantilla CSV</span>
              </Button>
            </div>
          </div>

          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-hairline bg-surface-subtle/75 px-5 py-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isUploading}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" size="md" disabled={isUploading || !selectedFile}>
              {isUploading ? (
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
      </aside>
    </div>
  );
}
