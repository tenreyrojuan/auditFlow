import { useEffect, useState } from 'react';
import type { SeverityMetricItem } from '@/modules/landing/domain/analyticsPreview';

export interface SeverityBreakdownBarsProps {
  totalLabel: string;
  items: readonly [SeverityMetricItem, SeverityMetricItem, SeverityMetricItem];
}

const BAR_FILL_CLASSES: Readonly<Record<SeverityMetricItem['id'], string>> = {
  critical: 'bg-status-danger-fg',
  medium: 'bg-status-warn-dot',
  resolved: 'bg-status-ok-fg',
};

const LABEL_TONE_CLASSES: Readonly<Record<SeverityMetricItem['id'], string>> = {
  critical: 'font-semibold text-status-danger-fg',
  medium: 'font-medium text-status-warn-fg',
  resolved: 'font-medium text-status-ok-fg',
};

export function SeverityBreakdownBars({ totalLabel, items }: SeverityBreakdownBarsProps) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setIsReady(true);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  return (
    <div className="border-t border-hairline bg-surface-subtle/70 px-4 py-3.5 sm:px-5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-ink">Distribución de desvíos por severidad</p>
        <span className="text-xs tabular-nums text-ink-muted">{totalLabel}</span>
      </div>

      <div className="space-y-2">
        {items.map((item) => (
          <div key={item.id} className="grid grid-cols-[4.5rem_1fr_5.5rem] items-center gap-3">
            <span className={`text-xs ${LABEL_TONE_CLASSES[item.id]}`}>{item.label}</span>

            <div className="h-2 overflow-hidden rounded-sm bg-hairline/80" aria-hidden="true">
              <div
                className={`h-full rounded-sm transition-[width] duration-500 ease-out ${BAR_FILL_CLASSES[item.id]}`}
                style={{ width: isReady ? `${item.barPercent}%` : '0%' }}
              />
            </div>

            <span className="text-right text-xs font-medium tabular-nums text-ink">
              {item.count}{' '}
              <span className="font-normal text-ink-muted">({item.shareFormatted})</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
