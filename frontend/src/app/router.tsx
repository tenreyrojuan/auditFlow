import {
  createBrowserRouter,
  Navigate,
  type RouteObject,
  RouterProvider,
} from 'react-router-dom';
import { ProtectedRoute } from '@/app/ProtectedRoute';
import { AuditEventDetailPage } from '@/modules/audit/pages/AuditEventDetailPage';
import { AuditPage } from '@/modules/audit/pages/AuditPage';
import { LoginPage } from '@/modules/auth/pages/LoginPage';
import { LandingPage } from '@/modules/landing/pages/LandingPage';
import { AnomalyDetailPage } from '@/modules/reconciliation/pages/AnomalyDetailPage';
import { ReconciliationPage } from '@/modules/reconciliation/pages/ReconciliationPage';
import { NewUploadPage } from '@/modules/uploads/pages/NewUploadPage';
import { UploadsPage } from '@/modules/uploads/pages/UploadsPage';
import { RouteErrorFallback } from '@/shared/ui/AppErrorBoundary';
import { AppLayout } from '@/shared/ui/AppLayout';

const routes: RouteObject[] = [
  {
    path: '/',
    element: <LandingPage />,
    errorElement: <RouteErrorFallback />,
  },
  {
    path: '/login',
    element: <LoginPage />,
    errorElement: <RouteErrorFallback />,
  },
  {
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorFallback />,
    children: [
      {
        path: '/uploads',
        element: <UploadsPage />,
      },
      {
        path: '/uploads/new',
        element: <NewUploadPage />,
      },
      {
        path: '/reconciliation',
        element: <ReconciliationPage />,
      },
      {
        path: '/reconciliation/:id',
        element: <AnomalyDetailPage />,
      },
      {
        path: '/audit',
        element: (
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'ADMIN']}>
            <AuditPage />
          </ProtectedRoute>
        ),
      },
      {
        path: '/audit/:id',
        element: (
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'ADMIN']}>
            <AuditEventDetailPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
];

export const router = createBrowserRouter(routes);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
