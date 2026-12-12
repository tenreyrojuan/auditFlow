import {
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { AlertCircle, FileSpreadsheet, RefreshCw, RotateCcw, X } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createUploadsHistoryColumns } from '@/modules/uploads/components/UploadsHistoryColumns';
import {
  INGESTION_STATUS_OPTIONS,
  SOURCE_TYPE_OPTIONS,
} from '@/modules/uploads/domain/uploads.rules';
import type { IngestionBatch } from '@/modules/uploads/domain/uploads.types';
import { humanizeBackendText } from '@/shared/domain/domainLabels';
import { Button } from '@/shared/ui/Button';
import { getColumnAriaSort } from '@/shared/ui/SortableColumnHeader';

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

const FILTER_CONTROL_CLASSES =
  'w-full rounded border border-hairline-strong bg-surface px-2 py-1 text-xs text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35';

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;
const SKELETON_COLS = [
  { key: 'id', width: 'w-9', right: false },
  { key: 'file', width: 'w-36', right: false },
  { key: 'source', width: 'w-28', right: false },
  { key: 'status', width: 'w-16', right: false },
  { key: 'rows', width: 'w-14', right: true },
  { key: 'hash', width: 'w-20', right: false },
  { key: 'createdAt', width: 'w-24', right: true },
] as const;
const RIGHT_ALIGNED_COLUMNS: ReadonlySet<string> = new Set(['rows', 'createdAt']);

function getStringFilter(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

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
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopyHash = useCallback((batchId: number, hash: string) => {
    if (!navigator.clipboard) return;
    void navigator.clipboard
      .writeText(hash)
      .then(() => {
        setCopiedId(batchId);
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 1800);
      })
      .catch(() => {
        setCopiedId(null);
      });
  }, []);

  const columns = useMemo(
    () => createUploadsHistoryColumns({ copiedId, onCopyHash: handleCopyHash }),
    [copiedId, handleCopyHash],
  );

  const table = useReactTable({
    data: batches,
    columns,
    pageCount: totalPages,
    state: {
      pagination: { pageIndex: page, pageSize },
      sorting,
      columnFilters,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    manualPagination: true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const hasLocalFilters = columnFilters.some(
    (entry) => typeof entry.value === 'string' && entry.value.trim().length > 0,
  );
  const visibleRows = table.getRowModel().rows;
  const readableError = errorMessage ? humanizeBackendText(errorMessage) : null;

  const handleResetLocalFilters = () => {
    setColumnFilters([]);
  };

  const fileColumn = table.getColumn('originalFilename');
  const sourceColumn = table.getColumn('sourceType');
  const statusColumn = table.getColumn('status');

  return (
    <section className="min-w-0 overflow-hidden rounded-md border border-hairline bg-surface">
      <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-semibold tracking-tight text-ink">Historial de cargas</h2>
          {isFetching && !isLoading && (
            <span className="text-xs text-ink-subtle">Actualizando...</span>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={onRetry} disabled={isFetching}>
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Actualizar</span>
        </Button>
      </div>

      {isError ? (
        <div role="alert" className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <AlertCircle className="h-5 w-5 text-status-danger-fg" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink">No se pudo cargar el historial de lotes</p>
            <p className="text-xs text-ink-muted">
              {readableError ?? 'Ocurrió un problema al consultar el servidor.'}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reintentar</span>
          </Button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto" aria-busy={isLoading}>
            {isLoading && (
              <span role="status" className="sr-only">
                Cargando historial de cargas...
              </span>
            )}
            <table className="w-full border-collapse text-left">
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr
                    key={group.id}
                    className={`bg-surface-subtle ${
                      !isLoading && batches.length > 0
                        ? 'border-b border-hairline'
                        : 'border-b border-hairline-strong'
                    }`}
                  >
                    {group.headers.map((header) => {
                      const isRight = RIGHT_ALIGNED_COLUMNS.has(header.column.id);
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          aria-sort={getColumnAriaSort(header.column)}
                          className={`whitespace-nowrap px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted first:pl-4 last:pr-4 ${
                            isRight ? 'text-right' : 'text-left'
                          }`}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(header.column.columnDef.header, header.getContext())}
                        </th>
                      );
                    })}
                  </tr>
                ))}
                {!isLoading && batches.length > 0 && (
                  <tr className="border-b border-hairline-strong bg-surface-subtle/50">
                    <td className="px-3 py-1.5 pl-4" />
                    <td className="px-3 py-1.5">
                      <input
                        type="search"
                        value={getStringFilter(fileColumn?.getFilterValue())}
                        onChange={(event) =>
                          fileColumn?.setFilterValue(event.target.value || undefined)
                        }
                        placeholder="Filtrar archivo..."
                        aria-label="Filtrar por nombre de archivo"
                        className={`${FILTER_CONTROL_CLASSES} min-w-[140px] max-w-[240px]`}
                      />
                    </td>
                    <td className="px-3 py-1.5">
                      <select
                        value={getStringFilter(sourceColumn?.getFilterValue())}
                        onChange={(event) =>
                          sourceColumn?.setFilterValue(event.target.value || undefined)
                        }
                        aria-label="Filtrar por origen"
                        className={`${FILTER_CONTROL_CLASSES} max-w-[180px]`}
                      >
                        <option value="">Todos los orígenes</option>
                        {SOURCE_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-1.5">
                      <select
                        value={getStringFilter(statusColumn?.getFilterValue())}
                        onChange={(event) =>
                          statusColumn?.setFilterValue(event.target.value || undefined)
                        }
                        aria-label="Filtrar por estado"
                        className={`${FILTER_CONTROL_CLASSES} max-w-[136px]`}
                      >
                        <option value="">Todos los estados</option>
                        {INGESTION_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-1.5" />
                    <td className="px-3 py-1.5" />
                    <td className="px-3 py-1.5 pr-4 text-right">
                      {hasLocalFilters && (
                        <button
                          type="button"
                          onClick={handleResetLocalFilters}
                          aria-label="Limpiar filtros de columna"
                          title="Limpiar filtros de columna"
                          className="inline-flex items-center gap-1 rounded border border-hairline-strong bg-surface px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          <span>Limpiar</span>
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </thead>
              <tbody
                className={`divide-y divide-hairline transition-opacity duration-150 ${
                  isFetching && !isLoading ? 'opacity-65' : 'opacity-100'
                }`}
              >
                {isLoading ? (
                  SKELETON_ROWS.map((rowKey) => (
                    <tr key={rowKey} className="animate-pulse">
                      {SKELETON_COLS.map((col) => (
                        <td
                          key={col.key}
                          className={`px-3 py-2.5 first:pl-4 last:pr-4 ${
                            col.right ? 'text-right' : 'text-left'
                          }`}
                        >
                          <div
                            className={`h-4 rounded bg-hairline/70 ${col.width} ${
                              col.right ? 'ml-auto' : ''
                            }`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : batches.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <FileSpreadsheet className="h-5 w-5 text-ink-subtle" aria-hidden="true" />
                        <p className="text-sm font-medium text-ink">Todavía no hay archivos importados</p>
                        <p className="max-w-sm text-xs text-ink-muted">
                          Usá «Importar CSV» para subir el primer archivo e iniciar el control contable.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : visibleRows.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <FileSpreadsheet className="h-5 w-5 text-ink-subtle" aria-hidden="true" />
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-ink">
                            Sin coincidencias para los filtros de columna
                          </p>
                          <p className="max-w-sm text-xs text-ink-muted">
                            Ningún lote de esta página coincide con los criterios ingresados.
                          </p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={handleResetLocalFilters}>
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Limpiar filtros de columna</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row) => (
                    <tr key={row.id} className="transition-colors duration-100 hover:bg-surface-subtle">
                      {row.getVisibleCells().map((cell) => {
                        const isRight = RIGHT_ALIGNED_COLUMNS.has(cell.column.id);
                        return (
                          <td
                            key={cell.id}
                            className={`px-3 py-2.5 align-middle first:pl-4 last:pr-4 ${
                              isRight ? 'text-right' : 'text-left'
                            }`}
                          >
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        );
                      })}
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
