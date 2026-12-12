import { AuthProvider } from '@/app/providers/AuthContext';
import { QueryProvider } from '@/app/providers/QueryProvider';
import { AppRouter, router } from '@/app/router';
import { ToastProvider } from '@/shared/ui/ToastProvider';

function handleLogoutNavigation() {
  void router.navigate('/login', { replace: true, state: null });
}

export function App() {
  return (
    <QueryProvider>
      <ToastProvider>
        <AuthProvider onLogout={handleLogoutNavigation}>
          <AppRouter />
        </AuthProvider>
      </ToastProvider>
    </QueryProvider>
  );
}
