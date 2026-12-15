import { Info } from 'lucide-react';
import { DEV_ADMIN_ACCOUNT } from '@/modules/auth/domain/auth.types';

export interface DevAccountSelectorProps {
  disabled: boolean;
  onSelectAccount: (email: string, password?: string) => void;
}

export function DevAccountSelector({ disabled, onSelectAccount }: DevAccountSelectorProps) {
  if (!import.meta.env.DEV) {
    return null;
  }

  return (
    <aside className="rounded-md border border-dashed border-hairline-strong bg-surface-subtle/75 px-4 py-3 text-xs text-ink-muted">
      <div className="mb-2 flex items-center gap-1.5 font-medium text-ink">
        <Info className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
        <span>Usuario administrador (desarrollo)</span>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSelectAccount(DEV_ADMIN_ACCOUNT.email)}
        className="flex w-full items-center justify-between gap-2 rounded-md border border-hairline bg-surface px-2.5 py-1.5 text-left transition-colors hover:border-hairline-strong hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60"
      >
        <span className="truncate font-mono text-xs text-ink" title={DEV_ADMIN_ACCOUNT.email}>
          {DEV_ADMIN_ACCOUNT.email}
        </span>
        <span className="shrink-0 whitespace-nowrap rounded-md border border-hairline bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-ink-muted">
          {DEV_ADMIN_ACCOUNT.roleLabel}
        </span>
      </button>
    </aside>
  );
}
