import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/ui/Button';

export interface TablePaginationProps {
  page: number;
  pageSize: number;
  totalPages: number;
  totalElements: number;
  isFirst: boolean;
  isLast: boolean;
  isFetching?: boolean;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
}

const NUMBER_FORMATTER = new Intl.NumberFormat('es-AR');

export function TablePagination({
  page,
  pageSize,
  totalPages,
  totalElements,
  isFirst,
  isLast,
  isFetching = false,
  itemLabel = 'registros',
  onPageChange,
}: TablePaginationProps) {
  const safeTotalPages = Math.max(totalPages, 1);
  const currentPageDisplay = totalElements === 0 ? 1 : Math.min(page + 1, safeTotalPages);
  const rangeStart = totalElements === 0 ? 0 : page * pageSize + 1;
  const rangeEnd = totalElements === 0 ? 0 : Math.min((page + 1) * pageSize, totalElements);

  const canGoPrevious = !isFirst && page > 0 && !isFetching;
  const canGoNext = !isLast && page + 1 < totalPages && !isFetching;

  return (
    <div
      className="flex flex-col gap-3 border-t border-hairline bg-surface-subtle/70 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between"
      aria-label="Paginación de resultados"
    >
      <p className="whitespace-nowrap text-xs text-ink-muted">
        {totalElements > 0 ? (
          <>
            Mostrando{' '}
            <span className="font-mono font-medium tabular-nums text-ink">
              {NUMBER_FORMATTER.format(rangeStart)}
            </span>{' '}
            a{' '}
            <span className="font-mono font-medium tabular-nums text-ink">
              {NUMBER_FORMATTER.format(rangeEnd)}
            </span>{' '}
            de{' '}
            <span className="font-mono font-medium tabular-nums text-ink">
              {NUMBER_FORMATTER.format(totalElements)}
            </span>{' '}
            {itemLabel}
          </>
        ) : (
          <>
            <span className="font-mono font-medium tabular-nums text-ink">0</span> {itemLabel}
          </>
        )}
      </p>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <span className="whitespace-nowrap text-xs text-ink-muted">
          Página{' '}
          <span className="font-mono font-medium tabular-nums text-ink">
            {NUMBER_FORMATTER.format(currentPageDisplay)}
          </span>{' '}
          de{' '}
          <span className="font-mono font-medium tabular-nums text-ink">
            {NUMBER_FORMATTER.format(safeTotalPages)}
          </span>
        </span>

        <div className="flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={!canGoPrevious}
            onClick={() => onPageChange(page - 1)}
            aria-label="Página anterior"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Anterior</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!canGoNext}
            onClick={() => onPageChange(page + 1)}
            aria-label="Página siguiente"
          >
            <span>Siguiente</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
