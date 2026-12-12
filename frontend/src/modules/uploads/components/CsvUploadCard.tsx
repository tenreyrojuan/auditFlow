import { FileSpreadsheet, FileUp, Loader2, Upload, X } from 'lucide-react';
import { type ChangeEvent, type DragEvent, type FormEvent, useRef, useState } from 'react';
import { UploadFeedbackBanner } from '@/modules/uploads/components/UploadFeedbackBanner';
import {
  EXPECTED_CSV_COLUMNS,
  formatFileSize,
  SOURCE_TYPE_OPTIONS,
} from '@/modules/uploads/domain/uploads.rules';
import type {
  IngestionBatch,
  SourceType,
  UploadErrorInfo,
} from '@/modules/uploads/domain/uploads.types';
import { Button } from '@/shared/ui/Button';

export interface CsvUploadCardProps {
  sourceType: SourceType;
  selectedFile: File | null;
  validationError: string | null;
  isUploading: boolean;
  uploadedBatch: IngestionBatch | null;
  uploadError: UploadErrorInfo | null;
  onSourceTypeChange: (sourceType: SourceType) => void;
  onFileSelect: (file: File | null) => void;
  onSubmit: () => void;
}

export function CsvUploadCard({
  sourceType,
  selectedFile,
  validationError,
  isUploading,
  uploadedBatch,
  uploadError,
  onSourceTypeChange,
  onFileSelect,
  onSubmit,
}: CsvUploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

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
    if (!isUploading) onFileSelect(event.dataTransfer.files?.[0] ?? null);
  };

  const dropzoneClasses = isDragging
    ? 'border-brand bg-brand-soft/45'
    : selectedFile
      ? 'border-hairline-strong bg-surface-subtle/60'
      : 'border-hairline-strong bg-canvas/70 hover:border-brand/60';

  return (
    <section className="rounded-md border border-hairline bg-surface p-5">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-ink">
              Cargar nuevo archivo CSV
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Elegí el origen contable y adjuntá el archivo para validarlo e incorporarlo al historial.
            </p>
          </div>
          <div className="w-full sm:w-64">
            <label htmlFor="upload-source-type" className="mb-1 block text-xs font-medium text-ink">
              Origen del archivo
            </label>
            <select
              id="upload-source-type"
              value={sourceType}
              disabled={isUploading}
              onChange={(event) => onSourceTypeChange(event.target.value as SourceType)}
              className="w-full rounded-md border border-hairline-strong bg-surface px-3 py-2 text-sm text-ink transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/25 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-ink-muted"
            >
              {SOURCE_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isUploading) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-md border border-dashed px-4 py-5 transition-colors ${dropzoneClasses}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            disabled={isUploading}
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Seleccionar archivo CSV"
          />
          {selectedFile ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-hairline bg-surface text-brand">
                  <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{selectedFile.name}</p>
                  <p className="font-mono text-xs tabular-nums text-ink-muted">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm" disabled={isUploading} onClick={() => onFileSelect(null)} aria-label="Quitar archivo seleccionado">
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Quitar</span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 text-center">
              <FileUp className="h-5 w-5 text-ink-muted" aria-hidden="true" />
              <p className="text-sm text-ink-muted">
                Arrastrá tu archivo <span className="font-mono text-xs text-ink">.csv</span> aquí o{' '}
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => inputRef.current?.click()}
                  className="font-medium text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  buscalo en tu equipo
                </button>
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-hairline pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-muted">
            Columnas esperadas:{' '}
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink">
              {EXPECTED_CSV_COLUMNS}
            </code>
          </p>
          <Button type="submit" disabled={isUploading || !selectedFile} className="shrink-0">
            {isUploading ? (
              <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /><span>Procesando archivo...</span></>
            ) : (
              <><Upload className="h-4 w-4" aria-hidden="true" /><span>Importar archivo</span></>
            )}
          </Button>
        </div>

        <UploadFeedbackBanner
          validationError={validationError}
          uploadError={uploadError}
          uploadedBatch={uploadedBatch}
        />
      </form>
    </section>
  );
}
