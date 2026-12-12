import {
  type ColumnDef,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { ChevronRight, FileSearch, RotateCcw, X } from 'lucide-react';
import { type KeyboardEvent, useMemo, useState } from 'react';
import { AuditStateTransition } from '@/modules/audit/components/AuditStateTransition';
import {
  AuditTableEmpty,
  AuditTableError,
  AuditTableLoading,
} from '@/modules/audit/components/AuditTableStates';
import {
  formatAuditTimestamp,
  getActorRoleLabel,
  getAuditActionTone,
} from '@/modules/audit/domain/audit.rules';
import type { AuditLogEntry } from '@/modules/audit/domain/audit.types';
import {
  formatActorDisplay,
  formatAuditAction,
  formatEntityType,
  humanizeBackendText,
} from '@/shared/domain/domainLabels';
import {
  compareIsoTimestamps,
  compareLocaleText,
  matchesSearchText,
} from '@/shared/domain/tableFilters';
import { Button } from '@/shared/ui/Button';
import {
  getColumnAriaSort,
  SortableColumnHeader,
} from '@/shared/ui/SortableColumnHeader';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface AuditLogsTableProps {
  entries: AuditLogEntry[];
  totalPages: number;
  selectedEventId: number | null;
  hasActiveFilters: boolean;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isForbidden: boolean;
  errorTitle: string | null;
  errorDetail: string | null;
  onInspect: (entry: AuditLogEntry) => void;
  onRetry: () => void;
  onResetFilters?: () => void;
}

const RIGHT_ALIGNED_COLUMNS: ReadonlySet<string> = new Set(['inspect']);
const FILTER_INPUT_CLASSES =
  'w-full rounded border border-hairline-strong bg-surface px-2 py-1 text-xs text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand-accent/35';

function getStringFilter(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function getActorSortableLabel(entry: AuditLogEntry): string {
  return formatActorDisplay({
    actorName: entry.actorName,
    actorEmail: entry.actorEmail,
    actorUserId: entry.actorUserId,
  }).label;
}

export function AuditLogsTable({
  entries,
  totalPages,
  selectedEventId,
  hasActiveFilters,
  isLoading,
  isFetching,
  isError,
  isForbidden,
  errorTitle,
  errorDetail,
  onInspect,
  onRetry,
  onResetFilters,
}: AuditLogsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const columns = useMemo<ColumnDef<AuditLogEntry>[]>(
    () => [
      {
        accessorKey: 'occurredAt',
        header: ({ column }) => <SortableColumnHeader column={column} label="Fecha y hora" />,
        sortingFn: (rowA, rowB) =>
          compareIsoTimestamps(rowA.original.occurredAt, rowB.original.occurredAt),
        cell: ({ row }) => (
          <span
            title={`UTC: ${row.original.occurredAt}`}
            className="block whitespace-nowrap text-left font-mono text-sm tabular-nums text-ink"
          >
            {formatAuditTimestamp(row.original.occurredAt)}
          </span>
        ),
      },
      {
        id: 'actor',
        accessorFn: (row) => `${getActorSortableLabel(row)} ${getActorRoleLabel(row.actorRole)}`,
        header: ({ column }) => <SortableColumnHeader column={column} label="Responsable" />,
        sortingFn: (rowA, rowB) =>
          compareLocaleText(
            getActorSortableLabel(rowA.original),
            getActorSortableLabel(rowB.original),
          ),
        filterFn: (row, _columnId, filterValue: unknown) => {
          const query = getStringFilter(filterValue);
          if (!query.trim()) {
            return true;
          }
          const searchable = `${getActorSortableLabel(row.original)} ${getActorRoleLabel(row.original.actorRole)}`;
          return matchesSearchText(searchable, query);
        },
        cell: ({ row }) => {
          const { actorName, actorEmail, actorUserId, actorRole } = row.original;
          const actor = formatActorDisplay({ actorName, actorEmail, actorUserId });
          return (
            <div className="flex flex-col whitespace-nowrap">
              {actor.userId ? (
                <span className="text-sm font-medium text-ink">
                  Usuario{' '}
                  <span className="font-mono tabular-nums text-ink-muted">#{actor.userId}</span>
                </span>
              ) : (
                <span
                  className={`max-w-44 truncate text-sm ${
                    actor.isEmail ? 'font-mono text-ink' : 'font-medium text-ink'
                  }`}
                  title={actor.label}
                >
                  {actor.label}
                </span>
              )}
              <span className="text-xs text-ink-muted">{getActorRoleLabel(actorRole)}</span>
            </div>
          );
        },
      },
      {
        accessorKey: 'action',
        header: ({ column }) => <SortableColumnHeader column={column} label="Acción" />,
        sortingFn: (rowA, rowB) =>
          compareLocaleText(
            formatAuditAction(rowA.original.action),
            formatAuditAction(rowB.original.action),
          ),
        filterFn: (row, _columnId, filterValue: unknown) =>
          matchesSearchText(
            formatAuditAction(row.original.action),
            getStringFilter(filterValue),
          ),
        cell: ({ row }) => (
          <StatusBadge
            label={formatAuditAction(row.original.action)}
            tone={getAuditActionTone(row.original.action)}
          />
        ),
      },
      {
        id: 'entity',
        accessorFn: (row) => `${formatEntityType(row.entityType)} ${row.entityId ?? ''}`,
        header: ({ column }) => <SortableColumnHeader column={column} label="Registro" />,
        sortingFn: (rowA, rowB) => {
          const typeCmp = compareLocaleText(
            formatEntityType(rowA.original.entityType),
            formatEntityType(rowB.original.entityType),
          );
          if (typeCmp !== 0) {
            return typeCmp;
          }
          return (rowA.original.entityId ?? 0) - (rowB.original.entityId ?? 0);
        },
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-sm font-medium text-ink">
              {formatEntityType(row.original.entityType)}
            </span>
            {row.original.entityId !== null && (
              <span className="font-mono text-sm tabular-nums text-ink-muted">
                #{row.original.entityId}
              </span>
            )}
          </div>
        ),
      },
      {
        id: 'summary',
        enableSorting: false,
        enableColumnFilter: false,
        header: 'Resumen del cambio',
        cell: ({ row }) => (
          <AuditStateTransition
            previousState={row.original.previousState}
            newState={row.original.newState}
            fallbackText={row.original.reason ? humanizeBackendText(row.original.reason) : null}
          />
        ),
      },
      {
        id: 'inspect',
        enableSorting: false,
        enableColumnFilter: false,
        header: () => <span className="sr-only">Detalle</span>,
        cell: ({ row }) => {
          const isSelected = row.original.id === selectedEventId;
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
      },
    ],
    [selectedEventId],
  );

  const table = useReactTable({
    data: entries,
    columns,
    pageCount: Math.max(totalPages, 1),
    state: {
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
    entry: AuditLogEntry,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onInspect(entry);
    }
  };

  if (isLoading) return <AuditTableLoading />;
  if (isError) {
    return (
      <AuditTableError
        isForbidden={isForbidden}
        title={errorTitle}
        detail={errorDetail ? humanizeBackendText(errorDetail) : null}
        onRetry={onRetry}
      />
    );
  }
  if (entries.length === 0) {
    return <AuditTableEmpty hasActiveFilters={hasActiveFilters} onResetFilters={onResetFilters} />;
  }

  const actorColumn = table.getColumn('actor');
  const actionColumn = table.getColumn('action');

  return (
    <div className={`overflow-x-auto transition-opacity duration-150 ${isFetching ? 'opacity-65' : ''}`}>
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
                      header.column.id === 'inspect' ? 'w-10 pr-3' : ''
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
                value={getStringFilter(actorColumn?.getFilterValue())}
                onChange={(event) =>
                  actorColumn?.setFilterValue(event.target.value || undefined)
                }
                placeholder="Filtrar responsable..."
                aria-label="Filtrar por responsable"
                className={`${FILTER_INPUT_CLASSES} min-w-[140px] max-w-[210px]`}
              />
            </td>
            <td className="px-4 py-1.5">
              <input
                type="search"
                value={getStringFilter(actionColumn?.getFilterValue())}
                onChange={(event) =>
                  actionColumn?.setFilterValue(event.target.value || undefined)
                }
                placeholder="Filtrar acción..."
                aria-label="Filtrar por acción"
                className={`${FILTER_INPUT_CLASSES} min-w-[130px] max-w-[190px]`}
              />
            </td>
            <td className="px-4 py-1.5" />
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
        <tbody className="divide-y divide-hairline bg-surface">
          {visibleRows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-6 py-12 text-center">
                <div className="flex flex-col items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded border border-hairline bg-surface-subtle text-ink-subtle">
                    <FileSearch className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-ink">
                      Sin coincidencias para los filtros de columna
                    </p>
                    <p className="max-w-sm text-xs text-ink-muted">
                      Ningún evento de esta página coincide con los criterios ingresados.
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
              const isSelected = row.original.id === selectedEventId;
              return (
                <tr
                  key={row.id}
                  tabIndex={0}
                  aria-selected={isSelected}
                  aria-label={`Inspeccionar evento #${row.original.id}: ${formatAuditAction(row.original.action)}`}
                  onClick={() => onInspect(row.original)}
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
                        } ${cell.column.id === 'inspect' ? 'w-10 pr-3' : ''}`}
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
