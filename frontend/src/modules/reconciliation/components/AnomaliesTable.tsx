import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { AlertTriangle, FileSearch, RefreshCw, Scale } from 'lucide-react';
import { useMemo } from 'react';
import {
  ANOMALY_SEVERITY_LABELS,
  ANOMALY_SEVERITY_TONES,
  ANOMALY_STATUS_LABELS,
  ANOMALY_STATUS_TONES,
  formatCuit,
  formatCurrencyArs,
  formatUtcToBaDateTime,
} from '@/modules/reconciliation/domain/reconciliation.rules';
import type { ReconciliationAnomaly } from '@/modules/reconciliation/domain/reconciliation.types';
import type { ApiError } from '@/shared/types/problemDetail';
import { Button } from '@/shared/ui/Button';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface AnomaliesTableProps {
  anomalies: ReconciliationAnomaly[];
  page: number;
  size: number;
  totalPages: number;
  selectedAnomalyId: number | null;
  isLoading: boolean;
  isFetching: boolean;
  error: ApiError | null;
  onRetry: () => void;
  onSelectAnomaly: (anomaly: ReconciliationAnomaly) => void;
}

const columnHelper = createColumnHelper<ReconciliationAnomaly>();

export function AnomaliesTable({
  anomalies,
  page,
  size,
  totalPages,
  selectedAnomalyId,
  isLoading,
  isFetching,
  error,
  onRetry,
  onSelectAnomaly,
}: AnomaliesTableProps) {
  const columns = useMemo(
    () => [
      columnHelper.accessor('id', {
        header: 'ID',
        cell: (info) => (
          <span className="font-mono text-xs tabular-nums text-ink-muted">#{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor('ruleCode', {
        header: 'Regla / Tipo',
        cell: (info) => (
          <div className="min-w-[180px] max-w-[280px]">
            <p className="font-mono text-xs font-medium text-ink">{info.getValue()}</p>
            <p className="truncate text-xs text-ink-muted" title={info.row.original.description}>
              {info.row.original.description}
            </p>
          </div>
        ),
      }),
      columnHelper.accessor('severity', {
        header: 'Severidad',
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
        header: 'Estado',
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
      columnHelper.display({
        id: 'reference',
        header: 'Referencia / Monto',
        cell: ({ row }) => {
          const { cuit, varianceAmount, actualAmount, expectedAmount } = row.original;
          const displayAmount = varianceAmount ?? actualAmount ?? expectedAmount;
          return (
            <div className="whitespace-nowrap font-mono text-xs tabular-nums">
              <p className="text-ink">{formatCuit(cuit)}</p>
              <p className="text-ink-muted">{formatCurrencyArs(displayAmount)}</p>
            </div>
          );
        },
      }),
      columnHelper.accessor('createdAt', {
        header: 'Detección',
        cell: (info) => (
          <span className="whitespace-nowrap font-mono text-xs tabular-nums text-ink-muted">
            {formatUtcToBaDateTime(info.getValue())}
          </span>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: () => <span className="sr-only">Acciones</span>,
        cell: ({ row }) => (
          <div className="text-right">
            <Button variant="secondary" size="sm" onClick={() => onSelectAnomaly(row.original)}>
              <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Revisar</span>
            </Button>
          </div>
        ),
      }),
    ],
    [onSelectAnomaly],
  );

  const table = useReactTable({
    data: anomalies,
    columns,
    pageCount: Math.max(totalPages, 1),
    state: { pagination: { pageIndex: page, pageSize: size } },
    manualPagination: true,
    manualSorting: true,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) {
    return (
      <div className="divide-y divide-hairline p-4" aria-busy="true" aria-label="Cargando anomalías">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-4 py-3">
            <div className="h-4 w-12 animate-pulse rounded bg-surface-subtle" />
            <div className="h-4 flex-1 animate-pulse rounded bg-surface-subtle" />
            <div className="h-5 w-20 animate-pulse rounded bg-surface-subtle" />
            <div className="h-5 w-24 animate-pulse rounded bg-surface-subtle" />
            <div className="h-7 w-20 animate-pulse rounded bg-surface-subtle" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <AlertTriangle className="h-7 w-7 text-status-danger-fg" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-ink">{error.title}</p>
          <p className="max-w-md text-xs text-ink-muted">{error.detail}</p>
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
      <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <Scale className="h-7 w-7 text-ink-subtle" aria-hidden="true" />
        <p className="text-sm font-medium text-ink">No se registran anomalías</p>
        <p className="max-w-sm text-xs text-ink-muted">
          No hay desvíos que coincidan con los filtros actuales. Podés limpiar los filtros o
          ejecutar el motor de conciliación.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id} className="border-b border-hairline bg-surface-subtle">
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  scope="col"
                  className="whitespace-nowrap px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-ink-muted"
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className={`divide-y divide-hairline ${isFetching ? 'opacity-65' : ''}`}>
          {table.getRowModel().rows.map((row) => {
            const isSelected = row.original.id === selectedAnomalyId;
            return (
              <tr
                key={row.id}
                className={`transition-colors ${
                  isSelected ? 'bg-brand-soft/45' : 'hover:bg-surface-subtle/70'
                }`}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-2.5 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
