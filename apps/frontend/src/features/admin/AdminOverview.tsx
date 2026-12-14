import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { AdminCharts } from './AdminCharts'
import { AdminIcon } from './AdminIcon'
import type { AdminIconName } from './AdminIcon'
import { AdminDialog, AdminSidebar, AdminToolbarActions, IconTile, adminInfo, adminNavigation, moderationNav, searchable } from './AdminShared'
import type { AdminInfoPanel, AdminNavigationItem, AdminToolbarMenu } from './AdminShared'
import { categories, categoryKeys, formatNumber, initialActivities, metrics, periodSamples, reports, totalReports } from './adminSamples'
import type { Activity, Category, Period, Report, Tone } from './adminSamples'

type Filter = 'all' | Category
type InfoPanel = AdminInfoPanel | 'privacy' | 'activity'
export type ReportOverlay = { report: Report; action: 'view' | 'review' }
type Overlay = { panel: InfoPanel } | ReportOverlay

const infoPanels = {
  ...adminInfo,
  privacy: { title: 'Trung tâm quyền riêng tư', description: 'Theo dõi số lượng yêu cầu theo trạng thái. Trang tổng quan chỉ hiển thị số liệu tổng hợp, không hiển thị tin nhắn riêng hoặc vị trí cá nhân.' },
  activity: { title: 'Nhật ký hoạt động quản trị', description: 'Hoạt động minh họa trên trang tổng quan.' },
} satisfies Record<InfoPanel, { title: string; description: string }>

const privacyStates: { label: string; value: number; icon: AdminIconName; tone: Tone }[] = [
  { label: 'Chờ tiếp nhận', value: 5, icon: 'clock', tone: 'blue' },
  { label: 'Đang xử lý', value: 10, icon: 'refresh', tone: 'green' },
  { label: 'Sắp đến hạn', value: 3, icon: 'alert', tone: 'orange' },
]

function PrivacyStates() {
  return <ul className="admin-privacy-states">
    {privacyStates.map(({ label, value, icon, tone }) => <li key={label}>
      <IconTile icon={icon} tone={tone} />
      <span><span>{label}</span><strong>{value}</strong></span>
    </li>)}
  </ul>
}

function ActivityList({ entries }: { entries: Activity[] }) {
  return <ol className="admin-activity-list">
    {entries.map(({ id, title, time, icon, tone }) => <li key={id} className={`admin-tone-${tone}`}>
      <IconTile icon={icon} tone={tone} />
      <div><p>{title}</p><span>{time}</span></div>
    </li>)}
  </ol>
}

export function ModerationQueue({ resolved, onView, onReview }: {
  resolved: number[]
  onView: (report: Report) => void
  onReview: (report: Report) => void
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const visibleReports = reports.filter((report) => filter === 'all' || report.category === filter)

  return <section className="admin-panel admin-moderation" id="admin-moderation" aria-labelledby="admin-moderation-title" tabIndex={-1}>
    <h2 id="admin-moderation-title"><AdminIcon name="shield" />Hàng đợi kiểm duyệt công khai</h2>
    <div className="admin-filters" role="group" aria-label="Lọc theo loại nội dung">
      <button type="button" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Tất cả ({totalReports - resolved.length})</button>
      {categoryKeys.map((category) => {
        const { label, count } = categories[category]
        const resolvedCount = reports.filter((report) => report.category === category && resolved.includes(report.id)).length
        return <button key={category} type="button" aria-pressed={filter === category} onClick={() => setFilter(category)}>{label} ({count - resolvedCount})</button>
      })}
    </div>
    <div className="admin-table-scroll" tabIndex={0} role="region" aria-labelledby="admin-moderation-title">
      <table className="admin-table">
        <thead><tr>
          <th scope="col">Loại nội dung</th><th scope="col">Lý do báo cáo</th><th scope="col">Thời gian</th>
          <th scope="col">Trạng thái</th><th scope="col">Hành động</th>
        </tr></thead>
        <tbody>{visibleReports.map((report) => {
          const { type, icon, tone } = categories[report.category]
          const done = resolved.includes(report.id)
          return <tr key={report.id}>
            <th scope="row"><div className="admin-report-name"><IconTile icon={icon} tone={tone} />
              <span><strong>{type}</strong><br />“{report.name}”</span>
            </div></th>
            <td>{report.reason}{report.detail && <> <br />({report.detail})</>}</td>
            <td className="admin-date">{report.date}<br />{report.time}</td>
            <td><span className={`admin-status${done ? ' is-done' : ''}`}>{done ? 'Đã xử lý' : 'Chờ xử lý'}</span></td>
            <td><div className="admin-report-actions">
              <button className="admin-button-outline" type="button" onClick={() => onView(report)}>Xem nội dung</button>
              <button className="admin-button-filled" type="button" disabled={done} onClick={() => onReview(report)}>Xử lý</button>
            </div></td>
          </tr>
        })}</tbody>
      </table>
    </div>
  </section>
}

function focusSection(id: string) {
  const target = document.getElementById(id)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView?.({ block: 'start' })
}

export function Component() {
  const navigate = useNavigate()
  const { hash, key } = useLocation()
  const [period, setPeriod] = useState<Period>(7)
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [resolved, setResolved] = useState<number[]>([])
  const [activities, setActivities] = useState(initialActivities)
  const [query, setQuery] = useState('')
  const [menu, setMenu] = useState<'search' | AdminToolbarMenu | null>(null)
  const [navOpen, setNavOpen] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (hash.startsWith('#admin-')) focusSection(hash.slice(1))
    else document.getElementById('admin-overview')?.scrollIntoView?.({ block: 'start' })
  }, [hash, key])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !overlay) {
        event.preventDefault()
        searchInput.current?.focus()
      }
      if (event.key === 'Escape') {
        setMenu(null)
        setNavOpen(false)
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [overlay])

  function openPanel(panel: InfoPanel) {
    setMenu(null)
    setOverlay({ panel })
  }

  function selectNavigation(item: AdminNavigationItem) {
    setNavOpen(false)
    setMenu(null)
    setQuery('')
    if ('panel' in item) openPanel(item.panel)
    else if ('target' in item) focusSection(item.target)
    else if (item.path === '/admin') focusSection('admin-overview')
    else {
      void navigate(item.path)
    }
  }

  function resolve(report: Report) {
    const now = new Date()
    const time = `${now.toLocaleDateString('vi-VN')} ${now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`
    setResolved((current) => [...current, report.id])
    setActivities((current) => [{ id: `resolved-${report.id}`, title: `Admin đã xử lý báo cáo về “${report.name}”`, time, icon: 'check', tone: 'green' }, ...current])
    setOverlay(null)
  }

  const searchQuery = searchable(query.trim())
  const navResults = adminNavigation.filter(({ label }) => searchable(label).includes(searchQuery))
  const reportResults = searchQuery ? reports.filter(({ name, reason }) => searchable(`${name} ${reason}`).includes(searchQuery)) : []
  const showSearch = menu === 'search' && searchQuery.length > 0

  return <div className="admin-page admin-overview">
    <title>Tổng quan quản trị · GoWhere</title>
    <AdminSidebar open={navOpen} onClose={() => { setNavOpen(false); setMenu(null) }} onSelect={selectNavigation} />

    <main className="admin-main" id="admin-overview" tabIndex={-1}>
      <div className="admin-topbar">
        <button className="admin-icon-button admin-menu-toggle" type="button" aria-label="Mở điều hướng" aria-controls="admin-navigation"
          aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}><AdminIcon name="menu" /></button>
        <div className="admin-search" onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setMenu((current) => current === 'search' ? null : current)
        }}>
          <AdminIcon name="search" />
          <input ref={searchInput} type="search" aria-label="Tìm kiếm chức năng, địa điểm, báo cáo"
            placeholder="Tìm kiếm chức năng, địa điểm, báo cáo..." value={query}
            onFocus={() => setMenu('search')} onChange={(event) => { setQuery(event.target.value); setMenu('search') }} />
          <kbd>Ctrl + K</kbd>
          {showSearch && <div className="admin-popover admin-search-results" aria-label="Kết quả tìm kiếm">
            {navResults.map((item) => <button key={item.label} type="button" onClick={() => selectNavigation(item)}><AdminIcon name={item.icon} />{item.label}</button>)}
            {reportResults.map((report) => <button key={report.id} type="button" onClick={() => {
              setQuery(''); setMenu(null); setOverlay({ report, action: 'view' })
            }}><AdminIcon name={categories[report.category].icon} />{report.name}</button>)}
            {!navResults.length && !reportResults.length && <p role="status">Không tìm thấy kết quả.</p>}
          </div>}
        </div>

        <div className="admin-toolbar">
          <label className="admin-period">
            <AdminIcon name="calendar" />
            <select aria-label="Khoảng thời gian" value={period} onChange={(event) => setPeriod(Number(event.target.value) as Period)}>
              <option value="7">7 ngày gần đây</option><option value="14">14 ngày gần đây</option><option value="30">30 ngày gần đây</option>
            </select>
            <AdminIcon name="chevron" />
          </label>
          <AdminToolbarActions menu={menu} onMenu={setMenu} onProfile={() => openPanel('profile')}>
            <button type="button" onClick={() => selectNavigation(moderationNav)}><AdminIcon name="flag" />{totalReports - resolved.length} báo cáo công khai chờ xử lý</button>
            <button type="button" onClick={() => openPanel('privacy')}><AdminIcon name="clock" />3 yêu cầu quyền riêng tư sắp đến hạn</button>
          </AdminToolbarActions>
        </div>
      </div>

      <header className="admin-heading">
        <div className="admin-title-row"><h1>Tổng quan quản trị</h1><span className="admin-sample-label">Dữ liệu mẫu</span></div>
        <p>Vận hành nền tảng an toàn, tôn trọng quyền riêng tư và mang lại trải nghiệm tốt cho cộng đồng GoWhere.</p>
        <div className="admin-privacy-banner">
          <AdminIcon name="shield" />
          <span>Không truy cập tin nhắn riêng / Không theo dõi vị trí cá nhân</span>
          <button type="button" className="admin-icon-button" aria-label="Thông tin quyền riêng tư" onClick={() => openPanel('privacy')}>
            <AdminIcon name="info" />
          </button>
        </div>
      </header>

      <div className="admin-metrics" aria-label="Chỉ số tổng quan">
        {metrics.map(({ id, title, value, icon, accent, tone }, index) => {
          const change = periodSamples[period].changes[index]
          const pending = id === 'admin-reports-count'
          const trendClass = pending ? ' is-alert' : ''
          return <section className="admin-panel admin-metric" key={id} id={id} tabIndex={-1}>
            <IconTile icon={icon} tone={tone} />
            <h2>{title}</h2>
            <div className="admin-metric-value">
              <strong>{formatNumber.format(pending ? value - resolved.length : value)}</strong>
              <IconTile icon={accent} tone={tone} />
            </div>
            <div className="admin-metric-foot"><span className={`admin-change${trendClass}`}><span aria-hidden="true">{change?.startsWith('−') ? '↓' : '↑'}</span> {change}</span>
              <span>so với {period} ngày trước</span></div>
          </section>
        })}
      </div>

      <AdminCharts period={period} />

      <div className="admin-lower">
        <ModerationQueue resolved={resolved} onView={(report) => setOverlay({ report, action: 'view' })}
          onReview={(report) => setOverlay({ report, action: 'review' })} />

        <div className="admin-lower-side">
          <section className="admin-panel admin-privacy-panel" id="admin-privacy" aria-labelledby="admin-privacy-title" tabIndex={-1}>
            <div className="admin-panel-heading"><h2 id="admin-privacy-title"><AdminIcon name="lock" />Yêu cầu quyền riêng tư</h2>
              <button className="admin-button-outline" type="button" onClick={() => openPanel('privacy')}>Mở Privacy Center <AdminIcon name="external" /></button>
            </div>
            <PrivacyStates />
          </section>
          <section className="admin-panel admin-activity" id="admin-activity" aria-labelledby="admin-activity-title" tabIndex={-1}>
            <div className="admin-panel-heading"><h2 id="admin-activity-title"><AdminIcon name="pulse" />Hoạt động quản trị gần đây</h2>
              <button className="admin-text-button" type="button" onClick={() => openPanel('activity')}>Xem nhật ký đầy đủ <AdminIcon name="arrow" /></button>
            </div>
            <ActivityList entries={activities.slice(0, 2)} />
          </section>
        </div>
      </div>

      <footer className="admin-footer">
        <span><AdminIcon name="shield" /><span><strong>Chính sách mẫu</strong> · Phân quyền theo vai trò · MFA bắt buộc · Ghi nhật ký quản trị</span></span>
        <button className="admin-text-button" type="button" onClick={() => openPanel('privacy')}><AdminIcon name="info" />Chính sách quyền riêng tư &amp; xử lý dữ liệu <AdminIcon name="external" /></button>
      </footer>
    </main>

    {overlay && ('panel' in overlay ? <AdminDialog title={infoPanels[overlay.panel].title} onClose={() => setOverlay(null)}>
      <p>{infoPanels[overlay.panel].description}</p>
      {overlay.panel === 'privacy' && <PrivacyStates />}
      {overlay.panel === 'activity' && <ActivityList entries={activities} />}
    </AdminDialog> : <ReportDialog overlay={overlay} resolve={resolve} onClose={() => setOverlay(null)} />)}
  </div>
}

export function ReportDialog({ overlay, resolve, onClose, onWarn }: {
  overlay: ReportOverlay
  resolve: (report: Report) => void
  onClose: () => void
  onWarn?: () => void
}) {
  return <AdminDialog title={overlay.action === 'view' ? 'Chi tiết báo cáo công khai' : 'Xử lý báo cáo'} onClose={onClose}>
      <dl className="admin-report-details">
        <div><dt>Địa điểm</dt><dd>{overlay.report.name}</dd></div>
        <div><dt>Loại nội dung</dt><dd>{categories[overlay.report.category].type}</dd></div>
        <div><dt>Lý do báo cáo</dt><dd>{overlay.report.reason}{overlay.report.detail && ` (${overlay.report.detail})`}</dd></div>
        <div><dt>Thời gian</dt><dd>{overlay.report.date} {overlay.report.time}</dd></div>
      </dl>
      {onWarn && <button className="admin-button-outline admin-confirm" type="button" onClick={onWarn}>Gửi cảnh báo cho tác giả</button>}
      {overlay.action === 'review' && <button className="admin-button-filled admin-confirm" type="button" onClick={() => resolve(overlay.report)}>Đánh dấu đã xử lý</button>}
  </AdminDialog>
}
