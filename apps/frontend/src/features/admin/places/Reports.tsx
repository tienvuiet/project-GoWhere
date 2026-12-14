import { useState } from 'react'
import { Link } from 'react-router'
import { AdminIcon as Icon } from '../AdminIcon'
import { searchable } from '../AdminShared'
import { address, business, date, price, reportStates, root, timestamp } from './model'
import type { Report } from './model'
import { Dialog, Empty, Fields, Identity, usePlaces } from './shared'

function ReportBadge({ state }: { state: number }) {
  return <span className={'pl-tag ' + ['DRAFT', 'ARCHIVED', 'ACTIVE', 'HIDDEN'][state]}>{reportStates[state]}</span>
}

function ReportDrawer({ report, close }: { report: Report; close: () => void }) {
  const { places, reports, setReports, save, request, notify } = usePlaces()
  const p = places.find((item) => item.id === report.place)!
  const [note, setNote] = useState(report.note)
  const [error, setError] = useState(false)
  function process(state: number) {
    if (state > 1 && !note.trim()) {
      setError(true)
      return
    }
    setReports(reports.map((r) => (r.id === report.id ? { ...r, state, note: note.trim() } : r)))
    save(
      p,
      'Báo cáo #' + report.id + ' · ' + report.reason,
      reportStates[report.state] + ' → ' + reportStates[state],
      note
    )
    notify(
      state > 1
        ? 'Đã xử lý và mô phỏng gửi thông báo GoWhere cho ' + report.author
        : 'Đã chuyển báo cáo sang bước xác minh.'
    )
    close()
  }
  const previous = reports.filter((r) => r.place === p.id && r.submitted < report.submitted)
  return (
    <Dialog title={'Báo cáo #' + report.id} drawer close={close}>
      <div className="pl-between">
        <Identity p={p} />
        <ReportBadge state={report.state} />
      </div>
      <Fields
        items={[
          ['Lý do báo cáo', report.reason],
          ['Người báo cáo', report.author],
          ['Ngày gửi', timestamp(report.submitted)],
          ['Mô tả', report.detail],
        ]}
      />
      <h3>Bằng chứng</h3>
      {report.evidence ? (
        <img src={report.evidence} className="pl-evidence" alt="Ảnh người dùng cung cấp" />
      ) : (
        <small>Không có tệp đính kèm.</small>
      )}
      <h3>Thông tin hiện tại</h3>
      <Fields
        items={[
          ['Địa chỉ', address(p)],
          ['Vị trí', p.lat + ', ' + p.lng],
          ['Kinh doanh', business[p.operation]],
          ['Khoảng giá', price(p)],
        ]}
      />
      <div className="pl-row">
        <Link className="pl-link" to={root + '/' + p.id + '/edit'}>
          Cập nhật thông tin địa điểm
        </Link>
        <button className="pl-link" onClick={() => request(p, 'operation')}>
          Cập nhật trạng thái kinh doanh
        </button>
        {p.status === 'ACTIVE' && (
          <button className="pl-link" onClick={() => request(p, 'hide')}>
            Ẩn địa điểm
          </button>
        )}
      </div>
      <h3>Báo cáo liên quan trước đây</h3>
      {previous.length ? (
        previous.map((r) => (
          <p key={r.id}>
            #{r.id} · {r.reason} · {reportStates[r.state]}
          </p>
        ))
      ) : (
        <small>Chưa có báo cáo trước đó.</small>
      )}
      {report.state < 2 ? (
        <>
          <label className="pl-field">
            Ghi chú xử lý *
            <textarea
              aria-invalid={error}
              aria-describedby={error ? 'pl-note-error' : undefined}
              value={note}
              onChange={(e) => {
                setNote(e.target.value)
                setError(false)
              }}
            />
          </label>
          {error && (
            <span id="pl-note-error" className="pl-error" role="alert">
              Nhập ghi chú trước khi kết thúc báo cáo.
            </span>
          )}
          <small>GoWhere sẽ mô phỏng gửi thông báo trong ứng dụng cho người báo cáo.</small>
          <div className="pl-actions">
            {report.state === 0 && (
              <button className="pl-btn" onClick={() => process(1)}>
                Bắt đầu xác minh
              </button>
            )}
            <button className="pl-btn" onClick={() => process(3)}>
              Từ chối báo cáo
            </button>
            <button className="pl-btn primary" onClick={() => process(2)}>
              Đánh dấu đã xử lý
            </button>
          </div>
        </>
      ) : (
        <p>Ghi chú xử lý · {report.note}</p>
      )}
    </Dialog>
  )
}

export function Reports({ placeId }: { placeId?: number }) {
  const { places, reports } = usePlaces()
  const [query, setQuery] = useState('')
  const [state, setState] = useState('')
  const [selected, setSelected] = useState<Report>()
  const rows = reports
    .filter((r) => (!placeId || placeId === r.place) && (!state || r.state === +state))
    .map((r) => ({ r, p: places.find((item) => item.id === r.place)! }))
    .filter(({ r, p }) => searchable([r.id, p.name, r.author, r.reason].join(' ')).includes(searchable(query.trim())))
  return (
    <>
      {!placeId && (
        <header className="pl-heading">
          <div>
            <h1>Báo cáo địa điểm</h1>
            <p>Xác minh thông tin chưa chính xác do cộng đồng gửi đến.</p>
          </div>
        </header>
      )}
      <section className="pl-panel pl-list">
        <div className="pl-filter">
          <label className="pl-search">
            <Icon name="search" />
            <input
              type="search"
              aria-label="Tìm báo cáo"
              placeholder="Tìm mã báo cáo, địa điểm, lý do, người gửi..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="pl-select">
            <select aria-label="Trạng thái báo cáo" value={state} onChange={(e) => setState(e.target.value)}>
              <option value="">Tất cả trạng thái</option>
              {reportStates.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
            <Icon name="chevron" />
          </label>
        </div>
        {rows.length ? (
          <table className="pl-table pl-reports">
            <thead>
              <tr>
                {['Mã báo cáo', 'Địa điểm', 'Lý do báo cáo', 'Người báo cáo', 'Ngày gửi', 'Trạng thái', 'Thao tác'].map(
                  (t) => (
                    <th key={t}>{t}</th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ r, p }) => (
                <tr key={r.id} onClick={() => setSelected(r)}>
                  <th scope="row">#{r.id}</th>
                  <td data-label="Địa điểm">{p.name}</td>
                  <td data-label="Lý do">{r.reason}</td>
                  <td data-label="Người báo cáo">{r.author}</td>
                  <td data-label="Ngày gửi">{date(r.submitted)}</td>
                  <td data-label="Trạng thái">
                    <ReportBadge state={r.state} />
                  </td>
                  <td>
                    <button className="pl-link" aria-label={'Xem báo cáo ' + r.id}>
                      Chi tiết
                      <Icon name="next" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>Không có báo cáo phù hợp.</Empty>
        )}
      </section>
      {selected && <ReportDrawer report={selected} close={() => setSelected(undefined)} />}
    </>
  )
}
