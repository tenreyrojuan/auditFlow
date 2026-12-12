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
    'border border-brand bg-brand text-white hover:border-brand-hover hover:bg-brand-hover active:bg-brand-hover disabled:border-brand/25 disabled:bg-brand/35 disabled:text-white/90 disabled:hover:border-brand/25 disabled:hover:bg-brand/35',
  secondary:
    'border border-hairline-strong bg-surface text-ink hover:border-ink-subtle/70 hover:bg-surface-subtle active:bg-surface-subtle disabled:border-hairline disabled:bg-surface-subtle/60 disabled:text-ink-subtle disabled:hover:border-hairline disabled:hover:bg-surface-subtle/60',
  ghost:
    'border border-transparent bg-transparent text-ink-muted hover:bg-surface-subtle hover:text-ink active:bg-surface-subtle disabled:text-ink-subtle/70 disabled:hover:bg-transparent disabled:hover:text-ink-subtle/70',
  danger:
    'border border-status-danger-fg bg-status-danger-fg text-white hover:border-status-danger-hover hover:bg-status-danger-hover active:bg-status-danger-hover disabled:border-status-danger-fg/25 disabled:bg-status-danger-fg/35 disabled:text-white/90 disabled:hover:border-status-danger-fg/25 disabled:hover:bg-status-danger-fg/35',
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
      className={`inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-canvas disabled:cursor-not-allowed ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
