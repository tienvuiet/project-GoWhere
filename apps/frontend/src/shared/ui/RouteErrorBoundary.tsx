import { Link } from 'react-router'

export function RouteErrorBoundary() {
  return <main><h1>Không thể mở trang</h1><Link to="/">Về trang chủ</Link></main>
}
