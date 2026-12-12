import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Eye } from 'lucide-react';
import { useMemo } from 'react';
import { AuditStateTransition } from '@/modules/audit/components/AuditStateTransition';
import {
  AuditTableEmpty,
  AuditTableError,
  AuditTableLoading,
} from '@/modules/audit/components/AuditTableStates';
import {
  formatAuditTimestamp,
  getActorRoleLabel,
  getAuditActionLabel,
  getAuditActionTone,
  getAuditEntityTypeLabel,
} from '@/modules/audit/domain/audit.rules';
import type { AuditLogEntry } from '@/modules/audit/domain/audit.types';
import { Button } from '@/shared/ui/Button';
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
}: AuditLogsTableProps) {
  const columns = useMemo<ColumnDef<AuditLogEntry>[]>(
    () => [
      {
        accessorKey: 'occurredAt',
        header: 'Fecha y hora',
        cell: ({ row }) => (
          <span title={`UTC: ${row.original.occurredAt}`} className="whitespace-nowrap font-mono text-xs tabular-nums text-ink">
            {formatAuditTimestamp(row.original.occurredAt)}
          </span>
        ),
      },
      {
        id: 'actor',
        header: 'Actor',
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-mono text-xs tabular-nums text-ink">
              {row.original.actorUserId !== null ? `USR-${row.original.actorUserId}` : 'SYSTEM'}
            </span>
            <span className="text-[11px] text-ink-muted">{getActorRoleLabel(row.original.actorRole)}</span>
          </div>
        ),
      },
      {
        accessorKey: 'action',
        header: 'Acción',
        cell: ({ row }) => (
          <StatusBadge label={getAuditActionLabel(row.original.action)} tone={getAuditActionTone(row.original.action)} />
        ),
      },
      {
        id: 'entity',
        header: 'Entidad',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-xs font-medium text-ink">{getAuditEntityTypeLabel(row.original.entityType)}</span>
            {row.original.entityId !== null && (
              <span className="font-mono text-xs tabular-nums text-ink-muted">#{row.original.entityId}</span>
            )}
          </div>
        ),
      },
      {
        id: 'summary',
        header: 'Resumen del cambio',
        cell: ({ row }) => (
          <AuditStateTransition
            previousState={row.original.previousState}
            newState={row.original.newState}
            fallbackText={row.original.reason}
          />
        ),
      },
      {
        id: 'inspect',
        header: () => <span className="sr-only">Inspección</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => onInspect(row.original)}>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Inspeccionar</span>
            </Button>
          </div>
        ),
      },
    ],
    [onInspect],
  );

  const table = useReactTable({
    data: entries,
    columns,
    pageCount: Math.max(totalPages, 1),
    manualPagination: true,
    manualSorting: true,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) return <AuditTableLoading />;
  if (isError) return <AuditTableError isForbidden={isForbidden} title={errorTitle} detail={errorDetail} onRetry={onRetry} />;
  if (entries.length === 0) return <AuditTableEmpty hasActiveFilters={hasActiveFilters} />;

  return (
    <div className={`overflow-x-auto transition-opacity duration-150 ${isFetching ? 'opacity-65' : ''}`}>
      <table className="min-w-full border-collapse text-left">
        <thead className="border-b border-hairline bg-surface-subtle">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th key={header.id} scope="col" className="px-4 py-2.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-hairline bg-surface">
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className={`transition-colors duration-100 ${
                row.original.id === selectedEventId ? 'bg-brand-soft/50' : 'hover:bg-surface-subtle/70'
              }`}
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-4 py-2.5 align-middle">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
