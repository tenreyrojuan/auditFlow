import { ChevronDown, FileSpreadsheet, FileUp, Info, Loader2, Upload, X } from 'lucide-react';
import {
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type RefObject,
  useRef,
  useState,
} from 'react';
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
  fileInputRef?: RefObject<HTMLInputElement | null>;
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
  fileInputRef,
  onSourceTypeChange,
  onFileSelect,
  onSubmit,
}: CsvUploadCardProps) {
  const internalInputRef = useRef<HTMLInputElement>(null);
  const resolvedInputRef = fileInputRef ?? internalInputRef;
  const [isDragging, setIsDragging] = useState(false);
  const [showCsvHeaders, setShowCsvHeaders] = useState(false);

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
    ? 'border-brand bg-brand-soft/50'
    : selectedFile
      ? 'border-hairline-strong bg-surface-subtle/80'
      : 'border-hairline-strong bg-canvas/65 hover:border-brand/60 hover:bg-surface-subtle/60';

  return (
    <section className="rounded-md border border-hairline bg-surface p-4 xl:sticky xl:top-20">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold tracking-tight text-ink">Nuevo lote CSV</h2>
          <p className="text-xs text-ink-muted">
            Elegí el origen contable y adjuntá el archivo para validarlo.
          </p>
        </div>

        <div>
          <label htmlFor="upload-source-type" className="mb-1 block text-xs font-medium text-ink">
            Origen del archivo
          </label>
          <select
            id="upload-source-type"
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

        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!isUploading) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded border border-dashed px-3.5 py-4 transition-colors ${dropzoneClasses}`}
        >
          <input
            ref={resolvedInputRef}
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
                  <p className="truncate text-xs font-medium text-ink" title={selectedFile.name}>
                    {selectedFile.name}
                  </p>
                  <p className="font-mono text-[11px] tabular-nums text-ink-muted">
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
              <FileUp className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-ink-muted">
                Arrastrá un archivo <span className="font-mono text-ink">.csv</span> o{' '}
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => resolvedInputRef.current?.click()}
                  className="rounded font-medium text-brand underline decoration-brand/40 underline-offset-2 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  buscalo en tu equipo
                </button>
              </p>
            </div>
          )}
        </div>

        <Button type="submit" disabled={isUploading || !selectedFile} className="w-full">
          {isUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Procesando archivo...</span>
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Importar archivo</span>
            </>
          )}
        </Button>

        <UploadFeedbackBanner
          validationError={validationError}
          uploadError={uploadError}
          uploadedBatch={uploadedBatch}
        />

        <div className="space-y-2 border-t border-hairline pt-3">
          <p className="text-xs leading-relaxed text-ink-muted">
            Columnas esperadas: CUIT, fecha, importe, moneda, comprobante y descripción.
          </p>
          <button
            type="button"
            aria-expanded={showCsvHeaders}
            aria-controls="csv-exact-headers"
            title={`Cabeceras CSV: ${EXPECTED_CSV_COLUMNS}`}
            onClick={() => setShowCsvHeaders((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded text-xs font-medium text-brand transition-colors hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35"
          >
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Ver nombres de cabecera CSV</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                showCsvHeaders ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
          {showCsvHeaders && (
            <div
              id="csv-exact-headers"
              className="rounded border border-hairline bg-surface-subtle px-2.5 py-2"
            >
              <code className="block break-words font-mono text-[11px] leading-relaxed text-ink">
                {EXPECTED_CSV_COLUMNS}
              </code>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
