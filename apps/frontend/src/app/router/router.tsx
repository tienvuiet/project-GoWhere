import { createBrowserRouter } from 'react-router'
import { RequireAuth } from './RequireAuth'
import { RouteErrorBoundary } from '../../shared/ui/RouteErrorBoundary'

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', lazy: () => import('../../features/home/HomePage') },
      { path: '/login', lazy: () => import('../../features/auth/pages/AuthPage') },
      { path: '/register', lazy: () => import('../../features/auth/pages/AuthPage') },
      {
        element: <RequireAuth roles={['ADMIN']} />,
        children: [
          { path: '/admin', lazy: () => import('../../features/admin/AdminOverview') },
          { path: '/admin/users', lazy: () => import('../../features/admin/AdminUsers') },
          { path: '/admin/places/*', lazy: () => import('../../features/admin/places/AdminPlaces') },
        ],
      },
      {
        element: <RequireAuth roles={['MODERATOR', 'ADMIN']} />,
        children: [{ path: '/moderator', lazy: () => import('../../features/admin/ModeratorPage') }],
      },
      { path: '/status', lazy: () => import('../../shared/ui/StatusPage') },
      {
        element: <RequireAuth roles={['USER', 'MODERATOR', 'ADMIN']} />,
        children: [{ path: '/account', lazy: () => import('../../features/auth/pages/AccountPage') }],
      },
      { path: '*', lazy: () => import('../../shared/ui/NotFoundPage') },
    ],
  },
])
