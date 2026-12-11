export type IngestionStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export type SourceType = 'AFIP_PURCHASES' | 'AFIP_SALES' | 'BANK_STATEMENT' | 'ERP_LEDGER';

export interface IngestionBatchSummary {
  id: number;
  sourceType: SourceType;
  originalFilename: string;
  fileHash: string;
  status: IngestionStatus;
  totalRows: number;
  processedRows: number;
  failedRows: number;
  createdAt: string;
}
