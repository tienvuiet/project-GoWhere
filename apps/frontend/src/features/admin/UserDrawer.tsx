import { useState } from 'react'
import { AdminIcon as Icon } from './AdminIcon'
import type { AdminIconName } from './AdminIcon'
import type { AdminUser } from './adminUserSamples'
import { actionNames, appeals, formatTime } from './userModeration'
import type { Action } from './userModeration'
import { UserIdentity, UserBadge, UserDialog, actionIcons } from './UserActions'

const tabs = { profile: 'Hồ sơ', history: 'Lịch sử xử lý', appeal: 'Khiếu nại' } as const
export type UserTab = keyof typeof tabs
const roleLabels = { USER: 'Người dùng', MODERATOR: 'Kiểm duyệt viên', ADMIN: 'Quản trị viên' }
const actions: Action[] = ['warn', 'restricted', 'suspended', 'banned']

export function AppealBadge({ user }: { user: AdminUser }) {
  const result = user.record.decision
  return (
    <span className={'um-badge ' + (!result ? 'restricted' : result.approved ? 'active' : 'banned')}>
      {!result ? 'Chờ xem xét' : result.approved ? 'Đã chấp nhận' : 'Đã từ chối'}
    </span>
  )
}

function History({ user }: { user: AdminUser }) {
  const entries = user.record.history
  return (
    <>
      <h3>Lịch sử xử lý</h3>
      {!entries.length ? (
        <p className="um-empty">Tài khoản này chưa có lịch sử xử lý.</p>
      ) : (
        <ol className="um-timeline">
          {entries.map((entry, i) => (
            <li key={entry.time + '-' + i}>
              <div className="um-line">
                <strong>{entry.title}</strong>
                <small>{formatTime(entry.time)}</small>
              </div>
              <span className="um-actor">{entry.actor}</span>
              <p>{entry.reason}</p>
              {entry.warning && (
                <details>
                  <summary>Xem cảnh báo</summary>
                  <p>{entry.warning.message}</p>
                  {entry.warning.evidence && <small>Tham chiếu · {entry.warning.evidence}</small>}
                </details>
              )}
              <span className="um-outcome">
                <Icon name="check" />
                {entry.outcome}
              </span>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

function UserAppeal({ user, act }: { user: AdminUser; act: (a: Action) => void }) {
  const appeal = appeals.find((a) => a.id === user.id)
  if (!appeal) return <p className="um-empty">Tài khoản này chưa gửi khiếu nại.</p>
  const decision = user.record.decision
  const original = user.record.history.find((h) => h.title === actionNames[appeal.status] && h.time < appeal.time)
  return (
    <div className="um-appeal">
      <div className="um-line">
        <h3>Đơn khiếu nại</h3>
        <AppealBadge user={user} />
      </div>
      <small>Ngày gửi · {formatTime(appeal.time)}</small>
      <h4>Biện pháp ban đầu</h4>
      <p>
        {actionNames[appeal.status]} · {original?.reason}
      </p>
      <h4>Lý do khiếu nại</h4>
      <p className="um-note">{appeal.reason}</p>
      {decision ? (
        <>
          <h4>Kết quả xem xét</h4>
          <p>{decision.note}</p>
          <p>{decision.restored ? 'Đã khôi phục quyền truy cập.' : 'Giữ nguyên trạng thái khi xử lý.'}</p>
        </>
      ) : (
        <div className="um-grid">
          <button className="um-btn red" onClick={() => act('reject')}>
            <Icon name="close" />
            Từ chối khiếu nại
          </button>
          <button className="um-btn primary" onClick={() => act('approve')}>
            <Icon name="check" />
            Chấp nhận khiếu nại
          </button>
        </div>
      )}
    </div>
  )
}

function Profile({ user, act, history }: { user: AdminUser; act: (a: Action) => void; history: () => void }) {
  const stats: [string, number, AdminIconName][] = [
    ['Đánh giá', user.reviews, 'star'],
    ['Ảnh đã tải', user.photos, 'photo'],
    ['Nhóm đã tạo', user.groups, 'group'],
    ['Báo cáo', user.reports, 'flag'],
    ['Cảnh báo', user.warnings, 'alert'],
  ]
  const { status, record } = user
  const locked = status === 'suspended' || status === 'banned'
  const restore = status === 'restricted' ? 'lift' : 'restore'
  return (
    <>
      <section>
        <h3>Thông tin tài khoản</h3>
        <dl className="um-details">
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Mã người dùng</dt>
            <dd>#{user.id}</dd>
          </div>
          <div>
            <dt>Ngày đăng ký</dt>
            <dd>{user.joined}</dd>
          </div>
          <div>
            <dt>Hoạt động gần nhất</dt>
            <dd>{user.lastActive}</dd>
          </div>
          <div>
            <dt>Vai trò</dt>
            <dd>
              {user.role === 'USER' ? 'Người dùng' : 'Người dùng · ' + roleLabels[user.role as keyof typeof roleLabels]}
            </dd>
          </div>
        </dl>
        {record.until && (
          <div className="um-note">
            <strong>
              {status === 'restricted' ? 'Hạn chế quyền' : 'Tạm khóa'} đến {formatTime(record.until)}
            </strong>
            {record.permissions && <p>{record.permissions.join(' · ')}</p>}
          </div>
        )}
      </section>
      <section>
        <h3>Thống kê tài khoản</h3>
        <div className="um-stats">
          {stats.map(([name, count, icon]) => (
            <div key={name}>
              <span>
                <Icon name={icon} />
                {count}
              </span>
              <small>{name}</small>
            </div>
          ))}
        </div>
      </section>
      <section>
        <div className="um-line">
          <h3>Xử lý tài khoản</h3>
          <button className="um-text" onClick={history}>
            <Icon name="history" />
            Xem lịch sử
          </button>
        </div>
        <div className="um-grid">
          {actions.map((action) => (
            <button
              key={action}
              className={'um-btn um-' + action}
              disabled={
                status === 'banned' ||
                (action === 'restricted' && status !== 'active') ||
                (action === 'suspended' && locked)
              }
              onClick={() => act(action)}
            >
              <Icon name={actionIcons[action]} />
              {actionNames[action]}
            </button>
          ))}
        </div>
        {status !== 'active' && (
          <button className="um-btn um-restore" onClick={() => act(restore)}>
            <Icon name="refresh" />
            {actionNames[restore]}
          </button>
        )}
      </section>
      <p className="um-privacy">
        <Icon name="shield" />
        Chỉ thông tin quản trị và số liệu tổng hợp được hiển thị. Nội dung trò chuyện riêng tư không có trong hồ sơ này.
      </p>
    </>
  )
}

export function UserDrawer({
  user,
  initialTab,
  close,
  act,
  notice,
}: {
  user: AdminUser
  initialTab: UserTab
  close: () => void
  act: (a: Action) => void
  notice: string
}) {
  const [tab, select] = useState<UserTab>(initialTab)
  const pending = !user.record.decision && appeals.some((a) => a.id === user.id)
  return (
    <UserDialog title="Chi tiết người dùng" drawer close={close}>
      <div className="um-drawer-scroll">
        <div className="um-profile">
          <UserIdentity user={user} />
          <UserBadge status={user.status} />
        </div>
        <nav aria-label="Thông tin người dùng" className="um-tabs">
          {(Object.keys(tabs) as UserTab[]).map((key) => (
            <button key={key} aria-current={key === tab ? 'page' : undefined} onClick={() => select(key)}>
              {tabs[key]}
              {key === 'appeal' && pending && <span aria-label="Chờ xem xét">1</span>}
            </button>
          ))}
        </nav>
        <div className="um-body" key={tab}>
          {tab === 'profile' ? (
            <Profile user={user} act={act} history={() => select('history')} />
          ) : tab === 'history' ? (
            <History user={user} />
          ) : (
            <UserAppeal user={user} act={act} />
          )}
        </div>
      </div>
      {notice && (
        <div className="um-toast" role="status">
          <Icon name="circleCheck" />
          {notice}
        </div>
      )}
    </UserDialog>
  )
}
