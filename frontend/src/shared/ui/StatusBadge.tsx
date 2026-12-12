export type BadgeTone = 'neutral' | 'closed' | 'info' | 'warning' | 'success' | 'danger';

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  mono?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'border-status-closed-border bg-status-closed-bg text-status-closed-fg',
  closed: 'border-status-closed-border bg-status-closed-bg text-status-closed-fg',
  info: 'border-brand/20 bg-brand-soft text-brand',
  warning: 'border-status-warn-border bg-status-warn-bg text-status-warn-fg',
  success: 'border-status-ok-border bg-status-ok-bg text-status-ok-fg',
  danger: 'border-status-danger-border bg-status-danger-bg text-status-danger-fg',
};

export function StatusBadge({
  label,
  tone = 'neutral',
  mono = false,
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium leading-4 ${
        mono ? 'font-mono tabular-nums' : ''
      } ${TONE_CLASSES[tone]} ${className}`}
    >
      {label}
    </span>
  );
}
