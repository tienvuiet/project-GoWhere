import { createBrowserRouter } from 'react-router'
import { RequireAuth } from './RequireAuth'
import { RouteErrorBoundary } from '../../shared/ui/RouteErrorBoundary'

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', lazy: () => import('../../shared/ui/StatusPage') },
      {
        element: <RequireAuth roles={['USER', 'ADMIN']} />,
        children: [{ path: '/account', lazy: () => import('../../features/auth/pages/AccountPage') }],
      },
      { path: '*', lazy: () => import('../../shared/ui/NotFoundPage') },
    ],
  },
])
