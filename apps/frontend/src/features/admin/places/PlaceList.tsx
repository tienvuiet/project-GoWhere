import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { AdminIcon as Icon } from '../AdminIcon'
import type { AdminIconName } from '../AdminIcon'
import { searchable } from '../AdminShared'
import { address, business, number, publication, relative, root, timestamp } from './model'
import { Empty, Identity, More, Operation, Rating, Status, options, usePlaces } from './shared'

export function PlaceList() {
  const { places, categories, reports, sources } = usePlaces()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const extra = ['operation', 'source', 'check'].filter((key) => get(key)).length
  const [advanced, setAdvanced] = useState(!!extra)
  const pending = new Set(reports.filter((r) => r.state < 2).map((r) => r.place))
  const counts = new Map<number, number>()
  reports.forEach((r) => counts.set(r.place, (counts.get(r.place) ?? 0) + 1))
  const metrics: [string, AdminIconName, number, string, string][] = [
    ['Tổng địa điểm', 'pin', places.length, '', ''],
    ['Đang hiển thị', 'eye', places.filter((p) => p.status === 'ACTIVE').length, 'status', 'ACTIVE'],
    ['Đang ẩn', 'hidden', places.filter((p) => p.status === 'HIDDEN').length, 'status', 'HIDDEN'],
    ['Cần kiểm tra', 'alert', pending.size, 'check', '1'],
  ]
  const term = searchable(get('q').trim())
  const filtered = places
    .filter(
      (p) =>
        (!term || searchable(p.name + ' ' + address(p)).includes(term)) &&
        (!get('category') ||
          [p.category, categories.find((c) => c.id === p.category)?.parent].includes(+get('category'))) &&
        (!get('area') || [p.ward, p.city].includes(get('area'))) &&
        (!get('status') || p.status === get('status')) &&
        (!get('operation') || p.operation === get('operation')) &&
        (!get('source') || p.source === +get('source')) &&
        (!get('check') || pending.has(p.id))
    )
    .sort((a, b) =>
      get('sort') === 'rating'
        ? b.stars - a.stars
        : get('sort') === 'reports'
          ? (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0)
          : b.updated - a.updated
    )
  const size = [8, 16, 32].includes(+get('size')) ? +get('size') : 8
  const last = Math.max(1, Math.ceil(filtered.length / size))
  const page = Math.min(last, Math.max(1, parseInt(get('page')) || 1))
  const start = (page - 1) * size
  const pages = Array.from({ length: last }, (_, i) => i + 1).filter(
    (i) =>
      i === 1 || i === last || Math.abs(page - i) <= 1 || (page <= 3 && i <= 4) || (page >= last - 2 && i >= last - 3)
  )
  function select(key: string, label: string, items: Record<string, string>) {
    return (
      <label className={'pl-select ' + key} key={key}>
        {key === 'sort' && <Icon name="sort" />}
        <select aria-label={label} value={get(key)} onChange={(e) => update(key, e.target.value)}>
          <option value="">{label}</option>
          {options(items)}
        </select>
        <Icon name="chevron" />
      </label>
    )
  }
  const areas = [...new Set(places.flatMap((p) => [p.city, p.ward]).filter(Boolean))]
  function reset() {
    setParams({}, { replace: true })
    setAdvanced(false)
  }
  return (
    <>
      <header className="pl-heading">
        <div>
          <h1>Quản lý địa điểm</h1>
          <p>Quản lý thông tin, chất lượng và trạng thái hiển thị của các địa điểm trên GoWhere.</p>
        </div>
        <Link className="pl-btn primary" to={root + '/new'}>
          <Icon name="plus" />
          Thêm địa điểm
        </Link>
      </header>
      <section className="pl-metrics" aria-label="Thống kê địa điểm">
        {metrics.map(([label, icon, value, key, filter]) => (
          <button
            key={label}
            className="pl-panel"
            type="button"
            aria-pressed={!!key && get(key) === filter}
            onClick={() => {
              setParams(key && get(key) !== filter ? { [key]: filter } : {}, { replace: true })
              setAdvanced(false)
            }}
          >
            <span>
              <Icon name={icon} />
            </span>
            <span>
              {label}
              <strong>{number(value)}</strong>
            </span>
          </button>
        ))}
      </section>
      <section className="pl-panel pl-list" aria-label="Danh sách địa điểm">
        <div className="pl-filter">
          <label className="pl-search">
            <Icon name="search" />
            <input
              aria-label="Tìm kiếm tên hoặc địa chỉ địa điểm"
              placeholder="Tìm kiếm tên hoặc địa chỉ địa điểm..."
              type="search"
              value={get('q')}
              onChange={(e) => update('q', e.target.value)}
            />
          </label>
          {select('category', 'Danh mục', Object.fromEntries(categories.map((c) => [c.id, c.name])))}
          {select('area', 'Khu vực', Object.fromEntries(areas.map((a) => [a, a])))}
          {select('status', 'Trạng thái hiển thị', publication)}
          <button className="pl-btn" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>
            <Icon name="sliders" />
            Bộ lọc{extra ? ' (' + extra + ')' : ''}
          </button>
          {select('sort', 'Mới cập nhật', { rating: 'Đánh giá cao nhất', reports: 'Nhiều báo cáo nhất' })}
          <button className="pl-btn pl-reset" title="Đặt lại bộ lọc" aria-label="Đặt lại bộ lọc" onClick={reset}>
            <Icon name="refresh" />
          </button>
        </div>
        {advanced && (
          <div className="pl-filter extra">
            {select('operation', 'Trạng thái kinh doanh', business)}
            {select('source', 'Nguồn dữ liệu', Object.fromEntries(sources.map((s) => [s.id, s.name])))}
            <label className="pl-row">
              <input
                type="checkbox"
                checked={!!get('check')}
                onChange={(e) => update('check', e.target.checked ? '1' : '')}
              />
              Cần kiểm tra
            </label>
            <button className="pl-link" onClick={reset}>
              Đặt lại bộ lọc
            </button>
          </div>
        )}
        {filtered.length ? (
          <table className="pl-table pl-places">
            <thead>
              <tr>
                {[
                  'Địa điểm',
                  'Danh mục',
                  'Đánh giá',
                  'Trạng thái kinh doanh',
                  'Trạng thái hiển thị',
                  'Báo cáo',
                  'Cập nhật gần nhất',
                  'Thao tác',
                ].map((t) => (
                  <th key={t} scope="col">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(start, start + size).map((p) => {
                const count = counts.get(p.id) ?? 0
                return (
                  <tr key={p.id} onClick={() => void navigate(root + '/' + p.id)}>
                    <th
                      scope="row"
                      onClick={(e) => {
                        if ((e.target as Element).closest('a')) e.stopPropagation()
                      }}
                    >
                      <Identity p={p} />
                    </th>
                    <td data-label="Danh mục">
                      {categories.find((c) => c.id === p.category)?.name || 'Chưa phân loại'}
                    </td>
                    <td data-label="Đánh giá">
                      <Rating p={p} />
                    </td>
                    <td data-label="Kinh doanh">
                      <Operation value={p.operation} />
                    </td>
                    <td data-label="Hiển thị">
                      <Status value={p.status} />
                    </td>
                    <td data-label="Báo cáo">
                      {count ? (
                        <Link
                          className={'pl-flag' + (pending.has(p.id) ? ' pending' : '')}
                          to={root + '/' + p.id + '?tab=reports'}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Icon name="flag" />
                          {count}
                        </Link>
                      ) : (
                        <span className="pl-zero">0</span>
                      )}
                    </td>
                    <td data-label="Cập nhật" title={timestamp(p.updated)}>
                      {relative(p.updated)}
                    </td>
                    <td>
                      <More p={p} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <Empty>
            Không tìm thấy địa điểm phù hợp.
            <button className="pl-link" onClick={reset}>
              Xóa bộ lọc
            </button>
          </Empty>
        )}
        <footer className="pl-pagination">
          <span role="status">
            Hiển thị {filtered.length ? start + 1 : 0} – {Math.min(start + size, filtered.length)} trong{' '}
            {number(filtered.length)} địa điểm
          </span>
          <label className="pl-select">
            <select aria-label="Số địa điểm mỗi trang" value={size} onChange={(e) => update('size', e.target.value)}>
              {[8, 16, 32].map((s) => (
                <option key={s} value={s}>
                  {s} / trang
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </label>
          <nav aria-label="Phân trang địa điểm">
            <button aria-label="Trang trước" disabled={page === 1} onClick={() => update('page', String(page - 1))}>
              <Icon name="previous" />
            </button>
            {pages.map((n, i) => (
              <span key={n}>
                {i > 0 && pages[i - 1] !== n - 1 && '…'}
                <button
                  aria-label={'Trang ' + n}
                  aria-current={page === n ? 'page' : undefined}
                  onClick={() => update('page', String(n))}
                >
                  {n}
                </button>
              </span>
            ))}
            <button aria-label="Trang sau" disabled={page === last} onClick={() => update('page', String(page + 1))}>
              <Icon name="next" />
            </button>
          </nav>
        </footer>
      </section>
    </>
  )
}
