import type { Column } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export type AriaSortState = 'ascending' | 'descending' | 'none';

export function getColumnAriaSort<TData, TValue>(
  column: Column<TData, TValue>,
): AriaSortState | undefined {
  if (!column.getCanSort()) {
    return undefined;
  }
  const sortDirection = column.getIsSorted();
  if (sortDirection === 'asc') {
    return 'ascending';
  }
  if (sortDirection === 'desc') {
    return 'descending';
  }
  return 'none';
}

export interface SortableColumnHeaderProps<TData, TValue> {
  column: Column<TData, TValue>;
  label: string;
  align?: 'left' | 'right';
}

export function SortableColumnHeader<TData, TValue>({
  column,
  label,
  align = 'left',
}: SortableColumnHeaderProps<TData, TValue>) {
  const sortDirection = column.getIsSorted();

  const handleToggleSort = () => {
    if (sortDirection === false) {
      column.toggleSorting(false);
    } else if (sortDirection === 'asc') {
      column.toggleSorting(true);
    } else {
      column.clearSorting();
    }
  };

  const ariaLabel =
    sortDirection === 'asc'
      ? `${label}, orden ascendente. Activar orden descendente`
      : sortDirection === 'desc'
        ? `${label}, orden descendente. Quitar orden`
        : `Ordenar por ${label} de forma ascendente`;

  return (
    <button
      type="button"
      onClick={handleToggleSort}
      aria-label={ariaLabel}
      className={`group/sort inline-flex items-center gap-1.5 rounded px-0.5 py-0.5 text-xs font-semibold uppercase tracking-wider transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 ${
        align === 'right' ? 'ml-auto justify-end' : 'justify-start'
      } ${sortDirection ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}
    >
      <span>{label}</span>
      {sortDirection === 'asc' ? (
        <ArrowUp className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
      ) : sortDirection === 'desc' ? (
        <ArrowDown className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
      ) : (
        <ArrowUpDown
          className="h-3.5 w-3.5 shrink-0 text-ink-subtle transition-colors group-hover/sort:text-ink-muted"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
