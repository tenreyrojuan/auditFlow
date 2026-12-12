import type { ColumnDef } from '@tanstack/react-table';
import { Check, Copy } from 'lucide-react';
import {
  formatBuenosAiresTimestamp,
  formatRowCount,
  INGESTION_STATUS_META,
  INGESTION_STATUS_SORT_RANK,
  truncateControlHash,
} from '@/modules/uploads/domain/uploads.rules';
import type { IngestionBatch } from '@/modules/uploads/domain/uploads.types';
import { formatSourceType, humanizeBackendText } from '@/shared/domain/domainLabels';
import {
  compareIsoTimestamps,
  compareLocaleText,
  matchesSearchText,
} from '@/shared/domain/tableFilters';
import { SortableColumnHeader } from '@/shared/ui/SortableColumnHeader';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface UploadsColumnsOptions {
  copiedId: number | null;
  onCopyHash: (batchId: number, hash: string) => void;
}

function getStringFilter(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function createUploadsHistoryColumns({
  copiedId,
  onCopyHash,
}: UploadsColumnsOptions): ColumnDef<IngestionBatch>[] {
  return [
    {
      accessorKey: 'id',
      header: ({ column }) => <SortableColumnHeader column={column} label="Lote" />,
      cell: ({ row }) => (
        <span className="whitespace-nowrap font-mono text-sm font-medium tabular-nums text-ink-muted">
          #{row.original.id}
        </span>
      ),
    },
    {
      accessorKey: 'originalFilename',
      header: ({ column }) => <SortableColumnHeader column={column} label="Archivo" />,
      sortingFn: (rowA, rowB) =>
        compareLocaleText(rowA.original.originalFilename, rowB.original.originalFilename),
      filterFn: (row, _columnId, filterValue: unknown) =>
        matchesSearchText(row.original.originalFilename, getStringFilter(filterValue)),
      cell: ({ row }) => {
        const readableError = row.original.errorSummary
          ? humanizeBackendText(row.original.errorSummary)
          : null;
        return (
          <div className="max-w-[200px] xl:max-w-[260px]">
            <p className="truncate text-sm font-medium text-ink" title={row.original.originalFilename}>
              {row.original.originalFilename}
            </p>
            {readableError && (
              <p className="truncate text-xs text-status-danger-fg" title={readableError}>
                {readableError}
              </p>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'sourceType',
      header: ({ column }) => <SortableColumnHeader column={column} label="Origen" />,
      sortingFn: (rowA, rowB) =>
        compareLocaleText(
          formatSourceType(rowA.original.sourceType),
          formatSourceType(rowB.original.sourceType),
        ),
      filterFn: (row, _columnId, filterValue: unknown) => {
        const expected = getStringFilter(filterValue);
        if (!expected) {
          return true;
        }
        return row.original.sourceType === expected;
      },
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-sm text-ink-muted">
          {formatSourceType(row.original.sourceType)}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <SortableColumnHeader column={column} label="Estado" />,
      sortingFn: (rowA, rowB) =>
        INGESTION_STATUS_SORT_RANK[rowA.original.status] -
        INGESTION_STATUS_SORT_RANK[rowB.original.status],
      filterFn: (row, _columnId, filterValue: unknown) => {
        const expected = getStringFilter(filterValue);
        if (!expected) {
          return true;
        }
        return row.original.status === expected;
      },
      cell: ({ row }) => {
        const meta = INGESTION_STATUS_META[row.original.status];
        return <StatusBadge label={meta.label} tone={meta.tone} />;
      },
    },
    {
      id: 'rows',
      accessorFn: (row) => row.totalRows,
      header: ({ column }) => <SortableColumnHeader column={column} label="Filas" align="right" />,
      sortingFn: (rowA, rowB) => {
        const totalDiff = rowA.original.totalRows - rowB.original.totalRows;
        if (totalDiff !== 0) {
          return totalDiff;
        }
        return rowA.original.processedRows - rowB.original.processedRows;
      },
      cell: ({ row }) => {
        const { processedRows, totalRows, failedRows } = row.original;
        return (
          <div className="whitespace-nowrap text-right font-mono text-sm tabular-nums text-ink">
            <span>
              {formatRowCount(processedRows)} / {formatRowCount(totalRows)}
            </span>
            {failedRows > 0 && (
              <span className="ml-1.5 text-xs text-status-danger-fg">
                ({formatRowCount(failedRows)} err.)
              </span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'fileHash',
      enableSorting: false,
      enableColumnFilter: false,
      header: 'Huella',
      cell: ({ row }) => {
        const isCopied = copiedId === row.original.id;
        return (
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span
              className="font-mono text-sm tabular-nums text-ink-muted"
              title={row.original.fileHash}
            >
              {truncateControlHash(row.original.fileHash, 8)}
            </span>
            <button
              type="button"
              onClick={() => onCopyHash(row.original.id, row.original.fileHash)}
              aria-label={
                isCopied
                  ? `Huella del lote ${row.original.id} copiada`
                  : `Copiar huella de control del lote ${row.original.id}`
              }
              title={isCopied ? 'Huella copiada al portapapeles' : 'Copiar huella completa'}
              className={`inline-flex h-6 w-6 items-center justify-center rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 ${
                isCopied
                  ? 'text-status-ok-fg'
                  : 'text-ink-subtle hover:bg-surface-subtle hover:text-ink'
              }`}
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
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
      header: ({ column }) => <SortableColumnHeader column={column} label="Fecha" align="right" />,
      sortingFn: (rowA, rowB) =>
        compareIsoTimestamps(rowA.original.createdAt, rowB.original.createdAt),
      cell: ({ row }) => (
        <span className="block whitespace-nowrap text-right font-mono text-sm tabular-nums text-ink-muted">
          {formatBuenosAiresTimestamp(row.original.createdAt)}
        </span>
      ),
    },
  ];
}
