type BadgeTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-300/70',
  info: 'bg-sky-50 text-sky-700 ring-sky-300/70',
  warning: 'bg-amber-50 text-amber-800 ring-amber-300/70',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-300/70',
  danger: 'bg-rose-50 text-rose-700 ring-rose-300/70',
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}
