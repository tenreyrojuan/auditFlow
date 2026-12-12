export type SourceType =
  | 'AFIP_PURCHASES'
  | 'AFIP_SALES'
  | 'BANK_STATEMENT'
  | 'ERP_LEDGER';

export type IngestionStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED';

export interface IngestionBatch {
  id: number;
  tenantId: string;
  sourceType: SourceType;
  originalFilename: string;
  fileHash: string;
  status: IngestionStatus;
  totalRows: number;
  processedRows: number;
  failedRows: number;
  errorSummary: string | null;
  uploadedBy: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadCsvInput {
  file: File;
  sourceType: SourceType;
  tenantId: string;
}

export interface FetchIngestionBatchesParams {
  tenantId: string;
  page: number;
  size: number;
}

export interface CsvValidationResult {
  valid: boolean;
  error: string | null;
}

export type IngestionStatusTone = 'neutral' | 'info' | 'success' | 'danger';

export interface IngestionStatusMeta {
  label: string;
  tone: IngestionStatusTone;
}

export type UploadErrorKind = 'duplicate' | 'validation' | 'network' | 'unexpected';

export interface UploadErrorInfo {
  kind: UploadErrorKind;
  status: number;
  title: string;
  detail: string;
  fieldErrors?: Record<string, string>;
}
