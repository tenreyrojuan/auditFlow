import {
  createBrowserRouter,
  Navigate,
  type RouteObject,
  RouterProvider,
} from 'react-router-dom';
import { ProtectedRoute } from '@/app/ProtectedRoute';
import { AuditPage } from '@/modules/audit/pages/AuditPage';
import { LoginPage } from '@/modules/auth/pages/LoginPage';
import { ReconciliationPage } from '@/modules/reconciliation/pages/ReconciliationPage';
import { UploadsPage } from '@/modules/uploads/pages/UploadsPage';
import { AppLayout } from '@/shared/ui/AppLayout';

const routes: RouteObject[] = [
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      {
        index: true,
        element: <Navigate to="/reconciliation" replace />,
      },
      {
        path: 'uploads',
        element: <UploadsPage />,
      },
      {
        path: 'reconciliation',
        element: <ReconciliationPage />,
      },
      {
        path: 'audit',
        element: (
          <ProtectedRoute allowedRoles={['SUPERVISOR', 'ADMIN']}>
            <AuditPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/reconciliation" replace />,
  },
];

export const router = createBrowserRouter(routes);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
