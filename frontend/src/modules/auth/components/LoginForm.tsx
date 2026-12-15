import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import type { FormEvent } from 'react';
import { DemoAccessSection } from '@/modules/auth/components/DemoAccessSection';
import { Button } from '@/shared/ui/Button';

export interface LoginFormProps {
  email: string;
  password: string;
  showPassword: boolean;
  isSubmitting: boolean;
  isSubmittingDemo: boolean;
  hasDemoAccess: boolean;
  demoEmail: string | null;
  errorMessage: string | null;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onToggleShowPassword: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onDemoLogin: () => void;
}

const INPUT_BASE_CLASS =
  'w-full rounded-md border border-hairline-strong bg-surface py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors focus:border-brand focus:ring-2 focus:ring-brand-accent/30 focus:outline-none disabled:cursor-not-allowed disabled:border-hairline disabled:bg-surface-subtle disabled:text-ink-muted';

export function LoginForm({
  email,
  password,
  showPassword,
  isSubmitting,
  isSubmittingDemo,
  hasDemoAccess,
  demoEmail,
  errorMessage,
  onEmailChange,
  onPasswordChange,
  onToggleShowPassword,
  onSubmit,
  onDemoLogin,
}: LoginFormProps) {
  const isSubmittingCredentials = isSubmitting && !isSubmittingDemo;
  return (
    <section className="rounded-md border border-hairline bg-surface p-7">
      <div className="mb-6">
        <h2 className="text-lg font-semibold tracking-tight text-ink">Iniciar sesión</h2>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          Ingresá con tus credenciales corporativas para acceder al espacio de trabajo.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-md border border-status-danger-border bg-status-danger-bg px-3.5 py-2.5 text-sm text-status-danger-fg"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-ink">
            Correo electrónico
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={isSubmitting}
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              placeholder="usuario@auditflow.local"
              className={`${INPUT_BASE_CLASS} pr-3 pl-9`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-ink">
            Contraseña
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              disabled={isSubmitting}
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="••••••••••••"
              className={`${INPUT_BASE_CLASS} pr-10 pl-9`}
            />
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onToggleShowPassword}
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-ink-subtle transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmittingCredentials}
          className="mt-2 w-full py-2.5"
        >
          {isSubmittingCredentials ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Verificando credenciales...
            </>
          ) : (
            'Ingresar'
          )}
        </Button>
      </form>

      {hasDemoAccess && (
        <DemoAccessSection
          disabled={isSubmitting}
          isLoading={isSubmittingDemo}
          demoEmail={demoEmail}
          onDemoLogin={onDemoLogin}
        />
      )}
    </section>
  );
}
