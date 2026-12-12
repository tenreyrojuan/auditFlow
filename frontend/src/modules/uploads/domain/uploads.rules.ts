import type {
  CsvValidationResult,
  IngestionStatus,
  IngestionStatusMeta,
  SourceType,
} from '@/modules/uploads/domain/uploads.types';

export const DEFAULT_TENANT_ID = 'default-tenant';
export const DEFAULT_UPLOADS_PAGE_SIZE = 10;

export const EXPECTED_CSV_COLUMNS =
  'cuit, issue_date, amount, currency, reference_number, description';

export const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  AFIP_PURCHASES: 'Libro IVA Compras (AFIP)',
  AFIP_SALES: 'Libro IVA Ventas (AFIP)',
  BANK_STATEMENT: 'Extracto bancario',
  ERP_LEDGER: 'Asientos contables (ERP)',
};

export const SOURCE_TYPE_OPTIONS: readonly { value: SourceType; label: string }[] = [
  { value: 'AFIP_PURCHASES', label: SOURCE_TYPE_LABELS.AFIP_PURCHASES },
  { value: 'AFIP_SALES', label: SOURCE_TYPE_LABELS.AFIP_SALES },
  { value: 'BANK_STATEMENT', label: SOURCE_TYPE_LABELS.BANK_STATEMENT },
  { value: 'ERP_LEDGER', label: SOURCE_TYPE_LABELS.ERP_LEDGER },
];

export const INGESTION_STATUS_META: Record<IngestionStatus, IngestionStatusMeta> = {
  PENDING: { label: 'Pendiente', tone: 'neutral' },
  PROCESSING: { label: 'Procesando', tone: 'info' },
  COMPLETED: { label: 'Procesado', tone: 'success' },
  FAILED: { label: 'Con errores', tone: 'danger' },
};

const INTEGER_FORMATTER = new Intl.NumberFormat('es-AR');

const BUENOS_AIRES_DATE_TIME_FORMATTER = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/**
 * Pure client-side validation for CSV files prior to upload.
 */
export function validateCsvFile(file: File | null): CsvValidationResult {
  if (!file) {
    return {
      valid: false,
      error: 'Seleccioná un archivo CSV para importar.',
    };
  }

  if (!file.name.toLowerCase().endsWith('.csv')) {
    return {
      valid: false,
      error: 'Formato no admitido. Solo se permiten archivos con extensión .csv.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'El archivo seleccionado está vacío. Verificá su contenido antes de subirlo.',
    };
  }

  return { valid: true, error: null };
}

export function formatRowCount(value: number): string {
  return INTEGER_FORMATTER.format(value);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) {
    return `${kilobytes.toFixed(1)} KB`;
  }
  return `${(kilobytes / 1024).toFixed(2)} MB`;
}

export function truncateControlHash(hash: string, visibleChars = 12): string {
  if (hash.length <= visibleChars) {
    return hash;
  }
  return `${hash.slice(0, visibleChars)}…`;
}

export function formatBuenosAiresTimestamp(isoUtc: string): string {
  const parsed = new Date(isoUtc);
  if (Number.isNaN(parsed.getTime())) {
    return isoUtc;
  }
  return BUENOS_AIRES_DATE_TIME_FORMATTER.format(parsed);
}
