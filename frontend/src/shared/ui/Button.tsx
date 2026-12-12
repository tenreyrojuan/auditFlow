import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'border border-brand bg-brand text-white hover:border-brand-hover hover:bg-brand-hover disabled:border-hairline-strong disabled:bg-hairline-strong disabled:text-ink-muted',
  secondary:
    'border border-hairline-strong bg-surface text-ink hover:border-ink-subtle/60 hover:bg-surface-subtle disabled:opacity-50',
  ghost:
    'border border-transparent bg-transparent text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-50',
  danger:
    'border border-status-danger-fg bg-status-danger-fg text-white hover:border-status-danger-hover hover:bg-status-danger-hover disabled:opacity-50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center cursor-pointer justify-center gap-2 rounded-md font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30 focus-visible:ring-offset-1 focus-visible:ring-offset-canvas disabled:cursor-not-allowed ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
