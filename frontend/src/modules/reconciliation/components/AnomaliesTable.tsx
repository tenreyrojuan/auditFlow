import {
  type ColumnFiltersState,
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import {
  AlertTriangle,
  ChevronRight,
  Play,
  RefreshCw,
  RotateCcw,
  Scale,
  X,
} from 'lucide-react';
import { type KeyboardEvent, useMemo, useState } from 'react';
import {
  ANOMALY_SEVERITY_LABELS,
  ANOMALY_SEVERITY_SORT_RANK,
  ANOMALY_SEVERITY_TONES,
  ANOMALY_STATUS_LABELS,
  ANOMALY_STATUS_SORT_RANK,
  ANOMALY_STATUS_TONES,
  compareAnomalyAmounts,
  formatCuit,
  formatCurrencyArs,
  formatUtcToBaDateTime,
  getAnomalyPrimaryAmount,
  matchesMinimumAmount,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type { ReconciliationAnomaly } from '@/modules/reconciliation/domain/reconciliation.types';
import { formatRuleCode, humanizeBackendText } from '@/shared/domain/domainLabels';
import {
  compareIsoTimestamps,
  compareLocaleText,
  matchesSearchText,
} from '@/shared/domain/tableFilters';
import type { ApiError } from '@/shared/types/problemDetail';
import { Button } from '@/shared/ui/Button';
import {
  getColumnAriaSort,
  SortableColumnHeader,
} from '@/shared/ui/SortableColumnHeader';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface AnomaliesTableProps {
  anomalies: ReconciliationAnomaly[];
  page: number;
  size: number;
  totalPages: number;
  selectedAnomalyId?: number | null;
  hasActiveFilters?: boolean;
  isLoading: boolean;
  isFetching: boolean;
  isRunning?: boolean;
  error: ApiError | null;
  onRetry: () => void;
  onSelectAnomaly: (anomaly: ReconciliationAnomaly) => void;
  onResetFilters?: () => void;
  onRunReconciliation?: () => void;
}

const columnHelper = createColumnHelper<ReconciliationAnomaly>();
const RIGHT_ALIGNED_COLUMNS: ReadonlySet<string> = new Set(['amount', 'createdAt', 'chevron']);
const FILTER_INPUT_CLASSES =
  'w-full rounded border border-hairline-strong bg-surface px-2 py-1 text-xs text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35';

const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;
const SKELETON_COLS = [
  { key: 'id', width: 'w-10', right: false },
  { key: 'rule', width: 'w-44', right: false },
  { key: 'severity', width: 'w-14', right: false },
  { key: 'status', width: 'w-20', right: false },
  { key: 'cuit', width: 'w-28', right: false },
  { key: 'amount', width: 'w-24', right: true },
  { key: 'createdAt', width: 'w-28', right: true },
  { key: 'chevron', width: 'w-4', right: true },
] as const;

function getStringFilter(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function AnomaliesTable({
  anomalies,
  page,
  size,
  totalPages,
  selectedAnomalyId = null,
  hasActiveFilters = false,
  isLoading,
  isFetching,
  isRunning = false,
  error,
  onRetry,
  onSelectAnomaly,
  onResetFilters,
  onRunReconciliation,
}: AnomaliesTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const columns = useMemo(
    () => [
      columnHelper.accessor('id', {
        header: ({ column }) => <SortableColumnHeader column={column} label="ID" />,
        cell: (info) => (
          <span className="whitespace-nowrap font-mono text-sm font-medium tabular-nums text-ink-muted">
            #{info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor('ruleCode', {
        header: ({ column }) => <SortableColumnHeader column={column} label="Tipo de desvío" />,
        sortingFn: (rowA, rowB) =>
          compareLocaleText(
            formatRuleCode(rowA.original.ruleCode),
            formatRuleCode(rowB.original.ruleCode),
          ),
        filterFn: (row, _columnId, filterValue: unknown) => {
          const query = getStringFilter(filterValue);
          if (!query.trim()) {
            return true;
          }
          const combined = `${formatRuleCode(row.original.ruleCode)} ${humanizeBackendText(row.original.description)}`;
          return matchesSearchText(combined, query);
        },
        cell: (info) => {
          const readableTitle = formatRuleCode(info.getValue());
          const readableDescription = humanizeBackendText(info.row.original.description);
          return (
            <div className="min-w-[180px] max-w-[280px]">
              <p className="truncate text-sm font-medium text-ink" title={readableTitle}>
                {readableTitle}
              </p>
              <p className="truncate text-xs text-ink-muted" title={readableDescription}>
                {readableDescription}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor('severity', {
        header: ({ column }) => <SortableColumnHeader column={column} label="Severidad" />,
        sortingFn: (rowA, rowB) =>
          ANOMALY_SEVERITY_SORT_RANK[rowA.original.severity] -
          ANOMALY_SEVERITY_SORT_RANK[rowB.original.severity],
        cell: (info) => {
          const severity = info.getValue();
          return (
            <StatusBadge
              label={ANOMALY_SEVERITY_LABELS[severity]}
              tone={ANOMALY_SEVERITY_TONES[severity]}
            />
          );
        },
      }),
      columnHelper.accessor('status', {
        header: ({ column }) => <SortableColumnHeader column={column} label="Estado" />,
        sortingFn: (rowA, rowB) =>
          ANOMALY_STATUS_SORT_RANK[rowA.original.status] -
          ANOMALY_STATUS_SORT_RANK[rowB.original.status],
        cell: (info) => {
          const status = info.getValue();
          return (
            <StatusBadge
              label={ANOMALY_STATUS_LABELS[status]}
              tone={ANOMALY_STATUS_TONES[status]}
            />
          );
        },
      }),
      columnHelper.accessor('cuit', {
        header: ({ column }) => <SortableColumnHeader column={column} label="CUIT" />,
        sortingFn: (rowA, rowB) =>
          compareLocaleText(rowA.original.cuit ?? '', rowB.original.cuit ?? ''),
        filterFn: (row, _columnId, filterValue: unknown) => {
          const query = getStringFilter(filterValue).trim();
          if (!query) {
            return true;
          }
          const rawCuit = row.original.cuit ?? '';
          const formattedCuit = formatCuit(rawCuit);
          const queryDigits = query.replace(/\D/g, '');
          const cuitDigits = rawCuit.replace(/\D/g, '');
          if (queryDigits.length > 0 && cuitDigits.includes(queryDigits)) {
            return true;
          }
          return matchesSearchText(`${rawCuit} ${formattedCuit}`, query);
        },
        cell: (info) => (
          <span className="whitespace-nowrap font-mono text-sm tabular-nums text-ink">
            {formatCuit(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor((row) => getAnomalyPrimaryAmount(row), {
        id: 'amount',
        header: ({ column }) => (
          <SortableColumnHeader column={column} label="Importe / Desvío" align="right" />
        ),
        sortingFn: (rowA, rowB) =>
          compareAnomalyAmounts(
            getAnomalyPrimaryAmount(rowA.original),
            getAnomalyPrimaryAmount(rowB.original),
          ),
        filterFn: (row, _columnId, filterValue: unknown) =>
          matchesMinimumAmount(getAnomalyPrimaryAmount(row.original), getStringFilter(filterValue)),
        cell: (info) => (
          <span className="block whitespace-nowrap text-right font-mono text-sm font-medium tabular-nums text-ink">
            {formatCurrencyArs(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor('createdAt', {
        header: ({ column }) => (
          <SortableColumnHeader column={column} label="Detección" align="right" />
        ),
        sortingFn: (rowA, rowB) =>
          compareIsoTimestamps(rowA.original.createdAt, rowB.original.createdAt),
        cell: (info) => (
          <span className="block whitespace-nowrap text-right font-mono text-sm tabular-nums text-ink-muted">
            {formatUtcToBaDateTime(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'chevron',
        enableSorting: false,
        enableColumnFilter: false,
        header: () => <span className="sr-only">Detalle</span>,
        cell: ({ row }) => {
          const isSelected = row.original.id === selectedAnomalyId;
          return (
            <div className="flex justify-end">
              <ChevronRight
                className={`h-4 w-4 transition-transform duration-150 ${
                  isSelected
                    ? 'translate-x-0.5 text-brand-accent'
                    : 'text-ink-subtle group-hover:translate-x-0.5 group-hover:text-brand-accent'
                }`}
                aria-hidden="true"
              />
            </div>
          );
        },
      }),
    ],
    [selectedAnomalyId],
  );

  const table = useReactTable({
    data: anomalies,
    columns,
    pageCount: Math.max(totalPages, 1),
    state: {
      pagination: { pageIndex: page, pageSize: size },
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

  const handleResetLocalFilters = () => {
    setColumnFilters([]);
  };

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    anomaly: ReconciliationAnomaly,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectAnomaly(anomaly);
    }
  };

  if (isLoading) {
    return (
      <div className="overflow-x-auto" aria-busy="true">
        <span role="status" className="sr-only">
          Cargando anomalías de conciliación...
        </span>
        <table className="min-w-full border-collapse text-left">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-hairline-strong bg-surface-subtle">
                {headerGroup.headers.map((header, index) => {
                  const isRight = RIGHT_ALIGNED_COLUMNS.has(header.column.id);
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      className={`whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted ${
                        isRight ? 'text-right' : 'text-left'
                      } ${index === 0 ? 'border-l-2 border-l-transparent' : ''} ${
                        header.column.id === 'chevron' ? 'w-10 pr-3' : ''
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
          </thead>
          <tbody className="divide-y divide-hairline">
            {SKELETON_ROWS.map((rowKey) => (
              <tr key={rowKey} className="animate-pulse">
                {SKELETON_COLS.map((col, index) => (
                  <td
                    key={col.key}
                    className={`px-4 py-2.5 ${col.right ? 'text-right' : 'text-left'} ${
                      index === 0 ? 'border-l-2 border-l-transparent' : ''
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
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <AlertTriangle className="h-6 w-6 text-status-danger-fg" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-ink">{error.title}</p>
          <p className="max-w-md text-xs text-ink-muted">{humanizeBackendText(error.detail)}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reintentar</span>
        </Button>
      </div>
    );
  }

  if (anomalies.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <Scale className="h-6 w-6 text-ink-subtle" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-ink">
            {hasActiveFilters ? 'Sin desvíos para los filtros aplicados' : 'Sin anomalías detectadas'}
          </p>
          <p className="max-w-sm text-xs text-ink-muted">
            {hasActiveFilters
              ? 'No hay desvíos que coincidan con el estado o la severidad seleccionados.'
              : 'No se registran desvíos abiertos ni históricos. Ejecutá una conciliación sobre los lotes importados.'}
          </p>
        </div>
        {hasActiveFilters && onResetFilters ? (
          <Button variant="secondary" size="sm" onClick={onResetFilters}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Limpiar filtros</span>
          </Button>
        ) : !hasActiveFilters && onRunReconciliation ? (
          <Button variant="secondary" size="sm" disabled={isRunning} onClick={onRunReconciliation}>
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isRunning ? 'Ejecutando conciliación...' : 'Ejecutar conciliación'}</span>
          </Button>
        ) : null}
      </div>
    );
  }

  const ruleColumn = table.getColumn('ruleCode');
  const cuitColumn = table.getColumn('cuit');
  const amountColumn = table.getColumn('amount');

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border-collapse text-left">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id} className="border-b border-hairline bg-surface-subtle">
              {headerGroup.headers.map((header, index) => {
                const isRight = RIGHT_ALIGNED_COLUMNS.has(header.column.id);
                return (
                  <th
                    key={header.id}
                    scope="col"
                    aria-sort={getColumnAriaSort(header.column)}
                    className={`whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted ${
                      isRight ? 'text-right' : 'text-left'
                    } ${index === 0 ? 'border-l-2 border-l-transparent' : ''} ${
                      header.column.id === 'chevron' ? 'w-10 pr-3' : ''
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
          <tr className="border-b border-hairline-strong bg-surface-subtle/50">
            <td className="border-l-2 border-l-transparent px-4 py-1.5" />
            <td className="px-4 py-1.5">
              <input
                type="search"
                value={getStringFilter(ruleColumn?.getFilterValue())}
                onChange={(event) =>
                  ruleColumn?.setFilterValue(event.target.value || undefined)
                }
                placeholder="Tipo o descripción..."
                aria-label="Filtrar por tipo o descripción"
                className={`${FILTER_INPUT_CLASSES} min-w-[150px]`}
              />
            </td>
            <td className="px-4 py-1.5" />
            <td className="px-4 py-1.5" />
            <td className="px-4 py-1.5">
              <input
                type="search"
                value={getStringFilter(cuitColumn?.getFilterValue())}
                onChange={(event) =>
                  cuitColumn?.setFilterValue(event.target.value || undefined)
                }
                placeholder="Filtrar CUIT..."
                aria-label="Filtrar por CUIT"
                className={`${FILTER_INPUT_CLASSES} min-w-[116px] font-mono tabular-nums placeholder:font-sans`}
              />
            </td>
            <td className="px-4 py-1.5">
              <input
                type="text"
                inputMode="decimal"
                value={getStringFilter(amountColumn?.getFilterValue())}
                onChange={(event) =>
                  amountColumn?.setFilterValue(event.target.value || undefined)
                }
                placeholder="Importe mín."
                aria-label="Filtrar por importe mínimo"
                className={`${FILTER_INPUT_CLASSES} min-w-[108px] text-right font-mono tabular-nums placeholder:font-sans`}
              />
            </td>
            <td className="px-4 py-1.5" />
            <td className="w-10 px-2 py-1.5 pr-3 text-right">
              {hasLocalFilters && (
                <button
                  type="button"
                  onClick={handleResetLocalFilters}
                  aria-label="Limpiar filtros de columna"
                  title="Limpiar filtros de columna"
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-hairline-strong bg-surface text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </td>
          </tr>
        </thead>
        <tbody
          className={`divide-y divide-hairline transition-opacity duration-150 ${
            isFetching ? 'opacity-65' : ''
          }`}
        >
          {visibleRows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-12 text-center">
                <div className="flex flex-col items-center gap-3">
                  <Scale className="h-6 w-6 text-ink-subtle" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-ink">
                      Sin coincidencias para los filtros de columna
                    </p>
                    <p className="max-w-sm text-xs text-ink-muted">
                      Ningún desvío de esta página coincide con los criterios ingresados.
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
            visibleRows.map((row) => {
              const isSelected = row.original.id === selectedAnomalyId;
              const readableRule = formatRuleCode(row.original.ruleCode);
              return (
                <tr
                  key={row.id}
                  tabIndex={0}
                  aria-selected={isSelected}
                  aria-label={`Revisar anomalía #${row.original.id}: ${readableRule}`}
                  onClick={() => onSelectAnomaly(row.original)}
                  onKeyDown={(event) => handleRowKeyDown(event, row.original)}
                  className={`group cursor-pointer transition-colors duration-100 focus-visible:bg-brand-soft/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-accent/50 ${
                    isSelected ? 'bg-brand-soft/45' : 'hover:bg-surface-subtle'
                  }`}
                >
                  {row.getVisibleCells().map((cell, index) => {
                    const isRight = RIGHT_ALIGNED_COLUMNS.has(cell.column.id);
                    return (
                      <td
                        key={cell.id}
                        className={`px-4 py-2.5 align-middle ${isRight ? 'text-right' : 'text-left'} ${
                          index === 0
                            ? `border-l-2 transition-colors duration-100 ${
                                isSelected
                                  ? 'border-l-brand-accent'
                                  : 'border-l-transparent group-hover:border-l-brand-accent group-focus-visible:border-l-brand-accent'
                              }`
                            : ''
                        } ${cell.column.id === 'chevron' ? 'w-10 pr-3' : ''}`}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
