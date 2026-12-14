import { useDeferredValue, useMemo, useState } from 'react'
import { AdminIcon as Icon } from './AdminIcon'
import type { AdminIconName } from './AdminIcon'
import { formatNumber } from './adminSamples'
import { emptyFilters, findUsers, getUser, originalStatus, totals } from './adminUserSamples'
import type { UserFilters } from './adminUserSamples'
import { appeals, formatTime, userStatuses, actionNames } from './userModeration'
import type { Changes } from './userModeration'
import { UserBadge, UserIdentity } from './UserActions'
import { AppealBadge } from './UserDrawer'

const n = (v: number) => formatNumber.format(v)
export function UserMetrics({ changes, select }: { changes: Changes; select: (type: string) => void }) {
  const counts = { ...totals }
  for (const [id, record] of Object.entries(changes)) {
    if (!record) continue
    const old = originalStatus(+id)
    if (old !== 'banned') counts[old]--
    if (record.status !== 'banned') counts[record.status]++
  }
  const metrics: [keyof typeof counts, string, AdminIconName][] = [
    ['users', 'Tổng người dùng', 'users'],
    ['active', 'Đang hoạt động', 'circleCheck'],
    ['restricted', 'Bị hạn chế', 'sliders'],
    ['suspended', 'Tạm khóa', 'lock'],
    ['reports', 'Báo cáo chờ xử lý', 'flag'],
  ]
  return (
    <section className="um-metrics" aria-label="Thống kê người dùng">
      {metrics.map(([key, label, icon]) => (
        <button key={key} className={'um-panel ' + key} onClick={() => select(key)}>
          <span className="um-tile">
            <Icon name={icon} />
          </span>
          <span>
            {label}
            <strong>{n(counts[key])}</strong>
          </span>
        </button>
      ))}
    </section>
  )
}

function DateFilter({ value, onChange }: { value: UserFilters; onChange: (f: UserFilters) => void }) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const invalid = !!(from && to && from > to)
  const short = (v: string) => v.split('-').reverse().join('/')
  const summary = [value.from && 'Từ ' + short(value.from), value.to && 'đến ' + short(value.to)]
    .filter(Boolean)
    .join(' ')
  return (
    <div
      className="um-date"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      <button
        className="um-select"
        aria-expanded={open}
        title={summary || 'Ngày đăng ký'}
        onClick={() => {
          setFrom(value.from)
          setTo(value.to)
          setOpen(!open)
        }}
      >
        <Icon name="calendar" />
        Ngày đăng ký{summary && <span className="um-dot" />}
        <Icon name="chevron" />
      </button>
      {open && (
        <div className="um-date-popup">
          <strong>Lọc theo ngày đăng ký</strong>
          <div className="um-fields">
            <label>
              Từ ngày
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              Đến ngày
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          {invalid && (
            <p className="um-error" role="alert">
              Ngày kết thúc phải từ ngày bắt đầu trở đi.
            </p>
          )}
          <div className="um-line">
            <button
              className="um-text"
              onClick={() => {
                onChange({ ...value, from: '', to: '' })
                setOpen(false)
              }}
            >
              Xóa khoảng ngày
            </button>
            <button
              className="um-btn primary"
              disabled={invalid}
              onClick={() => {
                onChange({ ...value, from, to })
                setOpen(false)
              }}
            >
              Áp dụng
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
export function Filters({ value, onChange }: { value: UserFilters; onChange: (f: UserFilters) => void }) {
  function select(key: keyof UserFilters, label: string, items: Record<string, string>) {
    return (
      <label className={'um-select ' + key}>
        {key === 'sort' && <Icon name="sort" />}
        <select aria-label={label} value={value[key]} onChange={(e) => onChange({ ...value, [key]: e.target.value })}>
          {key !== 'sort' && <option value="">{label}</option>}
          {Object.entries(items).map(([id, text]) => (
            <option key={id} value={id}>
              {text}
            </option>
          ))}
        </select>
        <Icon name="chevron" />
      </label>
    )
  }
  return (
    <div className="um-filters" role="group" aria-label="Bộ lọc người dùng">
      <label className="um-search">
        <Icon name="search" />
        <input
          type="search"
          placeholder="Tìm tên, email hoặc mã người dùng..."
          aria-label="Tìm tên, email hoặc mã người dùng"
          value={value.query}
          onChange={(e) => onChange({ ...value, query: e.target.value })}
        />
      </label>
      {select('status', 'Trạng thái', userStatuses)}
      <DateFilter value={value} onChange={onChange} />
      {select('warnings', 'Cảnh báo', { '0': '0 lần', '1': '1 lần', '2': '2 lần', '3': 'Từ 3 lần' })}
      {select('reported', 'Báo cáo', { yes: 'Có báo cáo', no: 'Không có' })}
      {select('sort', 'Sắp xếp', { newest: 'Mới nhất', oldest: 'Cũ nhất', reports: 'Nhiều báo cáo' })}
      <button
        className="um-btn um-reset"
        title="Đặt lại bộ lọc"
        aria-label="Đặt lại bộ lọc"
        onClick={() => onChange(emptyFilters)}
      >
        <Icon name="refresh" />
      </button>
    </div>
  )
}

function pageNumbers(current: number, last: number) {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)
  if (current <= 4) return [1, 2, 3, 4, 5, '…', last]
  if (current >= last - 3) return [1, '…', last - 4, last - 3, last - 2, last - 1, last]
  return [1, '…', current - 1, current, current + 1, '…', last]
}
const titles = [
  'Người dùng',
  'Email',
  'Ngày đăng ký',
  'Trạng thái',
  'Cảnh báo',
  'Báo cáo',
  'Hoạt động gần nhất',
  'Thao tác',
]

export function UserTable({
  filters,
  changes,
  page,
  setPage,
  open,
}: {
  filters: UserFilters
  changes: Changes
  page: number
  setPage: (n: number) => void
  open: (id: number) => void
}) {
  const [size, setSize] = useState(8)
  const deferred = useDeferredValue(filters)
  const ids = useMemo(() => findUsers(deferred, changes), [deferred, changes])
  const last = Math.max(1, Math.ceil(ids.length / size))
  const current = Math.min(page, last)
  const start = (current - 1) * size
  const users = ids.slice(start, start + size).map((id) => getUser(id, changes))
  return (
    <>
      {users.length ? (
        <table className="um-table" aria-label="Danh sách người dùng" aria-busy={deferred !== filters}>
          <thead>
            <tr>
              {titles.map((title) => (
                <th scope="col" key={title}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} onClick={() => open(user.id)}>
                <th scope="row">
                  <button className="um-profile-link" aria-label={'Xem hồ sơ ' + user.name}>
                    <UserIdentity user={user} />
                  </button>
                </th>
                <td data-label="Email">{user.email}</td>
                <td data-label="Ngày đăng ký">{user.joined.slice(0, 10)}</td>
                <td data-label="Trạng thái">
                  <UserBadge status={user.status} />
                </td>
                <td data-label="Cảnh báo">
                  <span className={'um-count ' + (user.warnings ? 'amber' : '')}>
                    {!!user.warnings && <Icon name="alert" />}
                    {user.warnings}
                  </span>
                </td>
                <td data-label="Báo cáo">
                  <span className={'um-count ' + (user.reports ? 'red' : '')}>
                    {!!user.reports && <Icon name="flag" />}
                    {user.reports}
                  </span>
                </td>
                <td data-label="Hoạt động gần nhất">
                  {user.lastActive.slice(0, 10)} <small>{user.lastActive.slice(11)}</small>
                </td>
                <td>
                  <button className="um-icon" title="Xem chi tiết" aria-label={'Chi tiết ' + user.name}>
                    <Icon name="next" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="um-empty" role="status">
          <Icon name="search" />
          Không tìm thấy người dùng phù hợp. Hãy thử thay đổi bộ lọc.
        </div>
      )}
      <footer className="um-pagination">
        <p aria-live="polite">
          Hiển thị {users.length ? n(start + 1) : 0} – {n(start + users.length)} trong {n(ids.length)} người dùng
        </p>
        <label className="um-select">
          <select
            aria-label="Số người dùng mỗi trang"
            value={size}
            onChange={(e) => {
              setSize(+e.target.value)
              setPage(1)
            }}
          >
            {[8, 16, 25, 50].map((s) => (
              <option key={s} value={s}>
                {s} / trang
              </option>
            ))}
          </select>
          <Icon name="chevron" />
        </label>
        <nav aria-label="Phân trang người dùng">
          <button aria-label="Trang trước" disabled={current === 1} onClick={() => setPage(current - 1)}>
            <Icon name="previous" />
          </button>
          {pageNumbers(current, last).map((p, i) =>
            typeof p === 'string' ? (
              <span key={'gap' + i}>{p}</span>
            ) : (
              <button
                key={p}
                aria-label={'Trang ' + p}
                aria-current={current === p ? 'page' : undefined}
                onClick={() => setPage(p)}
              >
                {n(p)}
              </button>
            )
          )}
          <button aria-label="Trang sau" disabled={current === last} onClick={() => setPage(current + 1)}>
            <Icon name="next" />
          </button>
        </nav>
      </footer>
    </>
  )
}

export function AppealTable({ changes, open }: { changes: Changes; open: (id: number) => void }) {
  const [state, setState] = useState('all')
  const users = appeals.map((appeal) => ({ appeal, user: getUser(appeal.id, changes) }))
  const rows = users.filter(
    ({ user }) => state === 'all' || (user.record.decision ? state === 'done' : state === 'pending')
  )
  return (
    <section className="um-panel">
      <nav className="um-tabs" aria-label="Trạng thái khiếu nại">
        {Object.entries({ all: 'Tất cả', pending: 'Chờ xem xét', done: 'Đã xử lý' }).map(([key, name]) => (
          <button key={key} aria-current={state === key ? 'page' : undefined} onClick={() => setState(key)}>
            {name}
          </button>
        ))}
      </nav>
      {rows.length ? (
        <table className="um-table um-appeals" aria-label="Danh sách khiếu nại">
          <thead>
            <tr>
              {['Người dùng', 'Biện pháp ban đầu', 'Lý do khiếu nại', 'Ngày gửi', 'Trạng thái', 'Thao tác'].map(
                (label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ appeal, user }) => (
              <tr key={user.id} onClick={() => open(user.id)}>
                <th scope="row">
                  <UserIdentity user={user} />
                </th>
                <td data-label="Biện pháp">{actionNames[appeal.status]}</td>
                <td data-label="Lý do">{appeal.reason}</td>
                <td data-label="Ngày gửi">{formatTime(appeal.time)}</td>
                <td data-label="Trạng thái">
                  <AppealBadge user={user} />
                </td>
                <td>
                  <button className="um-text" aria-label={'Xem khiếu nại của ' + user.name}>
                    {user.record.decision ? 'Chi tiết' : 'Xem xét'}
                    <Icon name="next" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="um-empty">Chưa có khiếu nại ở trạng thái này.</p>
      )}
    </section>
  )
}
