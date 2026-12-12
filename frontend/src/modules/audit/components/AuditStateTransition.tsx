import { ArrowRight } from 'lucide-react';
import { getAuditStateLabel, getAuditStateTone } from '@/modules/audit/domain/audit.rules';
import { StatusBadge } from '@/shared/ui/StatusBadge';

export interface AuditStateTransitionProps {
  previousState: string | null;
  newState: string | null;
  fallbackText?: string | null;
  showRawCodes?: boolean;
}

export function AuditStateTransition({
  previousState,
  newState,
  fallbackText = null,
  showRawCodes = false,
}: AuditStateTransitionProps) {
  const prev = previousState?.trim() || null;
  const next = newState?.trim() || null;

  if (prev && next) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="inline-flex flex-col gap-0.5">
          <StatusBadge label={getAuditStateLabel(prev)} tone={getAuditStateTone(prev)} />
          {showRawCodes && <span className="font-mono text-[11px] text-ink-subtle">{prev}</span>}
        </div>
        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
        <div className="inline-flex flex-col gap-0.5">
          <StatusBadge label={getAuditStateLabel(next)} tone={getAuditStateTone(next)} />
          {showRawCodes && <span className="font-mono text-[11px] text-ink-subtle">{next}</span>}
        </div>
      </div>
    );
  }

  const singleState = next ?? prev;
  if (singleState) {
    return (
      <div className="inline-flex flex-col gap-0.5">
        <StatusBadge label={getAuditStateLabel(singleState)} tone={getAuditStateTone(singleState)} />
        {showRawCodes && <span className="font-mono text-[11px] text-ink-subtle">{singleState}</span>}
      </div>
    );
  }

  if (fallbackText?.trim()) {
    return (
      <span className="block max-w-xs truncate text-xs text-ink-muted" title={fallbackText}>
        {fallbackText}
      </span>
    );
  }

  return <span className="font-mono text-xs text-ink-subtle">—</span>;
}
