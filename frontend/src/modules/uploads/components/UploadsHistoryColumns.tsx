import type { ColumnDef } from '@tanstack/react-table';
import { Check, Copy } from 'lucide-react';
import {
  formatBuenosAiresTimestamp,
  formatRowCount,
  INGESTION_STATUS_META,
  SOURCE_TYPE_LABELS,
  truncateControlHash,
} from '@/modules/uploads/domain/uploads.rules';
import type { IngestionBatch } from '@/modules/uploads/domain/uploads.types';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface UploadsColumnsOptions {
  copiedId: number | null;
  onCopyHash: (batchId: number, hash: string) => void;
}

export function createUploadsHistoryColumns({
  copiedId,
  onCopyHash,
}: UploadsColumnsOptions): ColumnDef<IngestionBatch>[] {
  return [
    {
      accessorKey: 'id',
      header: 'Lote',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium tabular-nums text-ink-muted">
          #{row.original.id}
        </span>
      ),
    },
    {
      accessorKey: 'originalFilename',
      header: 'Archivo',
      cell: ({ row }) => (
        <div className="max-w-64">
          <p className="truncate text-sm font-medium text-ink" title={row.original.originalFilename}>
            {row.original.originalFilename}
          </p>
          {row.original.errorSummary && (
            <p className="truncate text-xs text-status-danger-fg" title={row.original.errorSummary}>
              {row.original.errorSummary}
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'sourceType',
      header: 'Origen',
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-xs text-ink-muted">
          {SOURCE_TYPE_LABELS[row.original.sourceType]}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Estado',
      cell: ({ row }) => {
        const meta = INGESTION_STATUS_META[row.original.status];
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'rows',
      header: () => <span className="block text-right">Filas</span>,
      cell: ({ row }) => {
        const { processedRows, totalRows, failedRows } = row.original;
        return (
          <div className="whitespace-nowrap text-right font-mono text-xs tabular-nums text-ink">
            <span>
              {formatRowCount(processedRows)} / {formatRowCount(totalRows)}
            </span>
            {failedRows > 0 && (
              <span className="ml-1.5 text-status-danger-fg">
                ({formatRowCount(failedRows)} fallidas)
              </span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'fileHash',
      header: 'Huella de control',
      cell: ({ row }) => {
        const isCopied = copiedId === row.original.id;
        return (
          <div className="flex items-center gap-1.5">
            <span
              className="font-mono text-xs tabular-nums text-ink-muted"
              title={row.original.fileHash}
            >
              {truncateControlHash(row.original.fileHash)}
            </span>
            <button
              type="button"
              onClick={() => onCopyHash(row.original.id, row.original.fileHash)}
              aria-label={`Copiar huella de control del lote ${row.original.id}`}
              title={isCopied ? 'Copiada' : 'Copiar huella completa'}
              className="rounded p-1 text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30"
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5 text-status-ok-fg" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        );
      },
    },
    {
      accessorKey: 'createdAt',
      header: () => <span className="block text-right">Fecha de carga</span>,
      cell: ({ row }) => (
        <span className="block whitespace-nowrap text-right font-mono text-xs tabular-nums text-ink-muted">
          {formatBuenosAiresTimestamp(row.original.createdAt)}
        </span>
      ),
    },
  ];
}
