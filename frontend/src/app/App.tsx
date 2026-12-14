import { AuthProvider } from '@/app/providers/AuthContext';
import { QueryProvider } from '@/app/providers/QueryProvider';
import { AppRouter, router } from '@/app/router';
import { AppErrorBoundary } from '@/shared/ui/AppErrorBoundary';
import { ToastProvider } from '@/shared/ui/ToastProvider';

function handleLogoutNavigation() {
  void router.navigate('/login', { replace: true, state: null });
}

export function App() {
  return (
    <AppErrorBoundary>
      <QueryProvider>
        <ToastProvider>
          <AuthProvider onLogout={handleLogoutNavigation}>
            <AppRouter />
          </AuthProvider>
        </ToastProvider>
      </QueryProvider>
    </AppErrorBoundary>
  );
}
