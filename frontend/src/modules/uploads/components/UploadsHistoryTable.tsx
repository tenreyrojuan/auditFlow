import { flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { AlertCircle, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createUploadsHistoryColumns } from '@/modules/uploads/components/UploadsHistoryColumns';
import type { IngestionBatch } from '@/modules/uploads/domain/uploads.types';
import { Button } from '@/shared/ui/Button';

export interface UploadsHistoryTableProps {
  batches: IngestionBatch[];
  page: number;
  pageSize: number;
  totalPages: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  footer?: ReactNode;
}

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;
const SKELETON_COLS = [0, 1, 2, 3, 4, 5, 6] as const;

export function UploadsHistoryTable({
  batches,
  page,
  pageSize,
  totalPages,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onRetry,
  footer,
}: UploadsHistoryTableProps) {
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyHash = useCallback((batchId: number, hash: string) => {
    void navigator.clipboard?.writeText(hash);
    setCopiedId(batchId);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
  }, []);

  const columns = useMemo(
    () => createUploadsHistoryColumns({ copiedId, onCopyHash: handleCopyHash }),
    [copiedId, handleCopyHash],
  );

  const table = useReactTable({
    data: batches,
    columns,
    pageCount: totalPages,
    state: { pagination: { pageIndex: page, pageSize } },
    manualPagination: true,
    manualSorting: true,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <section className="overflow-hidden rounded-md border border-hairline bg-surface">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
        <h2 className="text-sm font-semibold tracking-tight text-ink">Historial de cargas</h2>
        {isFetching && !isLoading && <span className="text-xs text-ink-subtle">Actualizando...</span>}
      </div>

      {isError ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <AlertCircle className="h-5 w-5 text-status-danger-fg" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink">No se pudo cargar el historial de lotes</p>
            <p className="text-xs text-ink-muted">
              {errorMessage ?? 'Ocurrió un problema al consultar el servidor.'}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reintentar</span>
          </Button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id} className="border-b border-hairline bg-surface-subtle/70">
                    {group.headers.map((header) => (
                      <th key={header.id} scope="col" className="px-4 py-2.5 text-xs font-medium text-ink-muted">
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className={`divide-y divide-hairline transition-opacity duration-150 ${isFetching && !isLoading ? 'opacity-65' : 'opacity-100'}`}>
                {isLoading ? (
                  SKELETON_ROWS.map((rowKey) => (
                    <tr key={rowKey} className="animate-pulse">
                      {SKELETON_COLS.map((colKey) => (
                        <td key={colKey} className="px-4 py-3"><div className="h-3.5 w-24 rounded bg-surface-subtle" /></td>
                      ))}
                    </tr>
                  ))
                ) : batches.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <FileSpreadsheet className="h-5 w-5 text-ink-subtle" aria-hidden="true" />
                        <p className="text-sm font-medium text-ink">Todavía no hay archivos importados</p>
                        <p className="text-xs text-ink-muted">
                          Cargá un archivo CSV desde el panel superior para iniciar el control.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <tr key={row.id} className="transition-colors hover:bg-surface-subtle/50">
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3 align-middle">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {footer}
        </>
      )}
    </section>
  );
}
