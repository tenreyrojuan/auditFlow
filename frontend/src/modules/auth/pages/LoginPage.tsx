import { Loader2, ShieldCheck } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { DevAccountSelector } from '@/modules/auth/components/DevAccountSelector';
import { LoginBrandPanel } from '@/modules/auth/components/LoginBrandPanel';
import { LoginForm } from '@/modules/auth/components/LoginForm';
import { useLoginForm } from '@/modules/auth/hooks/useLoginForm';

export function LoginPage() {
  const form = useLoginForm();

  if (form.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div
          role="status"
          className="flex items-center gap-3 rounded-md border border-hairline bg-surface px-5 py-3.5 text-sm text-ink-muted"
        >
          <Loader2 className="h-4 w-4 animate-spin text-brand" aria-hidden="true" />
          <span>Verificando sesión activa...</span>
        </div>
      </div>
    );
  }

  if (form.isAuthenticated) {
    return <Navigate to={form.redirectTo} replace />;
  }

  return (
    <div className="grid min-h-screen bg-canvas text-ink lg:grid-cols-2">
      <LoginBrandPanel />

      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md space-y-4">
          <div className="mb-2 flex items-center gap-3 lg:hidden">
            <div className="bg-brand-gradient flex h-9 w-9 items-center justify-center rounded-md text-white">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-ink">AuditFlow</h1>
              <p className="text-xs text-ink-muted">Auditoría y Conciliación Financiera</p>
            </div>
          </div>

          <LoginForm
            email={form.email}
            password={form.password}
            showPassword={form.showPassword}
            isSubmitting={form.isSubmitting}
            isSubmittingDemo={form.isSubmittingDemo}
            hasDemoAccess={form.hasDemoAccess}
            demoEmail={form.demoEmail}
            errorMessage={form.errorMessage}
            onEmailChange={form.setEmail}
            onPasswordChange={form.setPassword}
            onToggleShowPassword={form.toggleShowPassword}
            onSubmit={form.handleSubmit}
            onDemoLogin={form.handleDemoLogin}
          />

          <DevAccountSelector
            disabled={form.isSubmitting}
            onSelectAccount={form.selectDevAccount}
          />
        </div>
      </main>
    </div>
  );
}
