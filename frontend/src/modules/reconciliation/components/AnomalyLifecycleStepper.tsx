import type { AnomalyStatus } from '@/modules/reconciliation/domain/reconciliation.types';

export interface AnomalyLifecycleStepperProps {
  status: AnomalyStatus;
}

interface LifecycleStep {
  key: string;
  label: string;
}

function getActiveStepIndex(status: AnomalyStatus): number {
  switch (status) {
    case 'DETECTED':
      return 0;
    case 'IN_REVIEW':
      return 1;
    case 'RECONCILED':
    case 'OBSERVED':
      return 2;
    case 'CLOSED':
      return 3;
  }
}

function getResolutionStepLabel(status: AnomalyStatus): string {
  if (status === 'OBSERVED') {
    return 'Observada';
  }
  if (status === 'RECONCILED') {
    return 'Conciliada';
  }
  return 'Resolución';
}

export function AnomalyLifecycleStepper({ status }: AnomalyLifecycleStepperProps) {
  const activeIndex = getActiveStepIndex(status);
  const steps: readonly LifecycleStep[] = [
    { key: 'detected', label: 'Detectada' },
    { key: 'in-review', label: 'En revisión' },
    { key: 'resolution', label: getResolutionStepLabel(status) },
    { key: 'closed', label: 'Cerrada' },
  ];

  return (
    <div
      aria-label="Ciclo de vida de la anomalía"
      className="rounded-md border border-hairline bg-surface px-5 py-3.5"
    >
      <ol className="grid grid-cols-4 gap-2">
        {steps.map((step, index) => {
          const isCompleted = index < activeIndex;
          const isCurrent = index === activeIndex;
          const stateText = isCurrent
            ? 'paso actual'
            : isCompleted
              ? 'paso completado'
              : 'paso pendiente';

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? 'step' : undefined}
              className="min-w-0"
            >
              <div
                aria-hidden="true"
                className={`h-1 w-full rounded-[2px] transition-colors ${
                  isCurrent
                    ? 'bg-brand'
                    : isCompleted
                      ? 'bg-brand/75'
                      : 'bg-hairline'
                }`}
              />
              <span
                className={`mt-1.5 block truncate text-xs leading-tight ${
                  isCurrent
                    ? 'font-semibold text-brand'
                    : isCompleted
                      ? 'font-medium text-ink'
                      : 'font-normal text-ink-subtle'
                }`}
                title={step.label}
              >
                {step.label}
              </span>
              <span className="sr-only"> ({stateText})</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
