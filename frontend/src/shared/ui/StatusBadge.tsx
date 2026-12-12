export type BadgeTone = 'neutral' | 'closed' | 'info' | 'warning' | 'success' | 'danger';

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  mono?: boolean;
  className?: string;
}

const TONE_TEXT_CLASSES: Record<BadgeTone, string> = {
  danger: 'font-semibold text-status-danger-fg',
  success: 'font-medium text-status-ok-fg',
  info: 'font-medium text-brand-accent',
  warning: 'font-normal text-ink-muted',
  neutral: 'font-normal text-ink-muted',
  closed: 'font-normal text-ink-muted',
};

export function StatusBadge({
  label,
  tone = 'neutral',
  mono = false,
  className = '',
}: StatusBadgeProps) {
  const monoClass = mono ? 'font-mono tabular-nums' : '';

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap text-sm leading-5 ${TONE_TEXT_CLASSES[tone]} ${monoClass} ${className}`}
    >
      {label}
    </span>
  );
}
