import { useState } from 'react'
import { Link } from 'react-router'
import { ModerationQueue, ReportDialog } from './AdminOverview'
import type { ReportOverlay } from './AdminOverview'
import { useAppSelector } from '../../app/hooks'
import { getUser } from './adminUserSamples'
import { assignedAccounts } from './userModeration'
import { ActionDialog } from './UserActions'

export function Component() {
  const [overlay, setOverlay] = useState<ReportOverlay | null>(null)
  const [resolved, setResolved] = useState<number[]>([])
  const [warning, setWarning] = useState(false)
  const [notice, setNotice] = useState('')
  const changes = useAppSelector(state => state.userModeration)
  const author = overlay && assignedAccounts[overlay.report.id]
  const canWarn = author && overlay && !resolved.includes(overlay.report.id) && changes[author]?.status !== 'banned'

  return <div className="admin-page moderator-page">
    <title>Kiểm duyệt công khai · GoWhere</title>
    <main className="admin-main">
      <header className="admin-heading">
        <h1>Kiểm duyệt công khai</h1>
        <span className="admin-sample-label">Dữ liệu mẫu</span>
        <Link className="admin-text-button" to="/account">Tài khoản</Link>
        <Link className="admin-text-button" to="/">Trang chủ</Link>
      </header>
      {notice && <p className="admin-privacy-banner" role="status">{notice}</p>}
      <ModerationQueue resolved={resolved} onView={(report) => setOverlay({ report, action: 'view' })}
        onReview={(report) => setOverlay({ report, action: 'review' })} />
      {overlay && <ReportDialog overlay={overlay} onClose={() => setOverlay(null)}
        onWarn={canWarn ? () => setWarning(true) : undefined} resolve={({ id }) => {
        setResolved((current) => [...current, id])
        setOverlay(null)
      }} />}
      {warning && overlay && author && <ActionDialog user={getUser(author, changes)} action="warn"
        report={{ id: overlay.report.id, title: overlay.report.name }}
        close={() => setWarning(false)} done={message => { setNotice(message); setWarning(false); setOverlay(null) }} />}
    </main>
  </div>
}
