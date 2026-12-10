import { Link } from 'react-router'
import { useAppDispatch } from '../../../app/hooks'
import { useCurrentUserQuery } from '../api/authApi'
import { sessionEnded } from '../authSlice'

export function Component() {
  const dispatch = useAppDispatch()
  const { data } = useCurrentUserQuery()
  return <main>
    <Link to="/">GoWhere</Link>
    <h1>Tài khoản</h1>
    {data && <p>{data.subject}</p>}
    <button onClick={() => dispatch(sessionEnded())}>Đăng xuất</button>
  </main>
}
