import { Link, Outlet } from 'react-router'
import { useAppSelector } from '../hooks'
import { selectAccessToken, useCurrentUserQuery } from '../../features/auth'
import type { Role } from '../../features/auth'

export function RequireAuth({ roles }: { roles: Role[] }) {
  const token = useAppSelector(selectAccessToken)
  const { data: user, isFetching, isError, refetch } = useCurrentUserQuery(undefined, { skip: !token })

  if (!token) return <main><h1>Cần đăng nhập</h1><Link to="/login">Đăng nhập</Link></main>
  if (isError) return <main><h1>Không thể xác minh phiên</h1><button onClick={() => void refetch()}>Thử lại</button></main>
  if (isFetching || !user) return <main role="status">Đang xác minh phiên…</main>
  if (!roles.some((role) => user.roles.includes(role))) {
    return <main><h1>Không có quyền truy cập</h1><Link to="/">Về trang chủ</Link></main>
  }
  return <Outlet />
}
