import { useStatusQuery } from '../../services/api/statusApi'

export function Component() {
  const { data, isError, refetch } = useStatusQuery()
  return <main>
    <h1>GoWhere</h1>
    <p role="status">{data ? 'API đang hoạt động.' : isError ? 'Không thể kết nối API.' : 'Đang kiểm tra kết nối…'}</p>
    {isError && <button onClick={() => void refetch()}>Thử lại</button>}
  </main>
}
