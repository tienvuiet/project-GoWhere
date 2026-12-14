import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { selectAccessToken, useCurrentUserQuery } from '../auth'
import { AdminIcon as Icon } from './AdminIcon'
import type { AdminIconName } from './AdminIcon'
import type { AdminUser } from './adminUserSamples'
import {
  actionNames,
  appeals,
  canDecide,
  day,
  formatTime,
  levels,
  moderate,
  permissions,
  reasons,
  userStatuses,
} from './userModeration'
import type { Action, Submission, UserStatus } from './userModeration'
import './admin-users.css'

export const actionIcons: Record<Action, AdminIconName> = {
  warn: 'alert',
  restricted: 'sliders',
  suspended: 'pause',
  banned: 'ban',
  restore: 'refresh',
  lift: 'refresh',
  approve: 'circleCheck',
  reject: 'close',
}
export function UserIdentity({ user }: { user: AdminUser }) {
  return (
    <span className="um-identity">
      {user.portrait ? (
        <span className="um-avatar" data-portrait={user.portrait} aria-hidden="true" />
      ) : (
        <span className={'um-avatar um-initials' + (user.id % 2 ? ' alt' : '')} aria-hidden="true">
          {user.name
            .split(' ')
            .slice(-2)
            .map((word) => word[0])
            .join('')}
        </span>
      )}
      <span>
        <strong>{user.name}</strong>
        <small>@{user.username}</small>
      </span>
    </span>
  )
}

export function UserBadge({ status }: { status: UserStatus }) {
  return <span className={'um-badge ' + status}>{userStatuses[status]}</span>
}

export function UserDialog({
  title,
  children,
  close,
  drawer = false,
  icon,
  variant = '',
}: {
  title: string
  children: ReactNode
  close: () => void
  drawer?: boolean
  icon?: AdminIconName
  variant?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const label = useId()
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={label}
      className={'um-dialog ' + (drawer ? 'um-drawer ' : '') + variant}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (drawer && event.target === ref.current && event.clientX < ref.current.getBoundingClientRect().left) close()
      }}
    >
      <div className="um-dialog-head">
        <h2 id={label}>
          {icon && (
            <span className="um-tile">
              <Icon name={icon} />
            </span>
          )}
          {title}
        </h2>
        <button type="button" className="um-icon" aria-label="Đóng" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  )
}

function warningText(reason: string) {
  const description: Record<string, string> = {
    'Spam đánh giá': 'Bạn đã đăng nhiều đánh giá có nội dung trùng lặp.',
    'Nội dung không phù hợp': 'Nội dung bạn đăng không phù hợp với Quy tắc cộng đồng GoWhere.',
    'Mạo danh': 'Tài khoản của bạn đang sử dụng thông tin của người khác để mạo danh.',
    'Quấy rối': 'Chúng tôi đã ghi nhận hành vi quấy rối người dùng khác.',
    'Quảng cáo trái phép': 'Bạn đã đăng quảng cáo trái phép trên GoWhere.',
  }
  return (
    (description[reason] ?? 'Hoạt động của bạn đã vi phạm Quy tắc cộng đồng GoWhere.') +
    ' Vui lòng xem lại Quy tắc cộng đồng và điều chỉnh nội dung đã đăng. Nếu tiếp tục vi phạm, tài khoản của bạn có thể bị hạn chế quyền hoặc tạm khóa.'
  )
}

const durations = [1, 3, 7, 30]
const dateValue = (time: number) => {
  const d = new Date(time)
  return new Date(time - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

type Props = { user: AdminUser; close: () => void; done: (message: string) => void } & (
  | { action: Action; report?: never }
  | { action: 'warn'; report: { id: number; title: string } }
)

export function ActionDialog({ user, action, report, close, done }: Props) {
  const dispatch = useAppDispatch()
  const token = useAppSelector(selectAccessToken)
  const { data: operator } = useCurrentUserQuery(undefined, { skip: !token })
  const isWarning = action === 'warn'
  const isAppeal = action === 'approve' || action === 'reject'
  const temporary = action === 'restricted' || action === 'suspended'
  const appeal = appeals.find((item) => item.id === user.id)
  const [start] = useState(Date.now)
  const [reason, setReason] = useState(isWarning ? (report ? reasons[1]! : reasons[0]!) : '')
  const [level, setLevel] = useState(levels[Math.min(user.warnings, 2)]!)
  const [edited, setEdited] = useState<string>()
  const [reference, setReference] = useState(report ? 'Báo cáo #' + report.id + ' · ' + report.title : '')
  const [selected, setSelected] = useState<string[]>([])
  const [length, setLength] = useState('7')
  const [custom, setCustom] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [restore, setRestore] = useState(false)
  const [error, setError] = useState('')
  const end = length === 'custom' ? new Date(custom).getTime() : start + Number(length) * day
  const message = edited ?? warningText(reason)
  const title = actionNames[action]
  const destructive = action === 'banned' || action === 'suspended' || action === 'reject'
  function submit() {
    const now = Date.now()
    if (action === 'restricted' && !selected.length) return setError('Chọn ít nhất một quyền cần hạn chế.')
    if (temporary && !(end > now)) return setError('Chọn thời điểm kết thúc trong tương lai.')
    if (!reason.trim()) return setError(isAppeal ? 'Nhập lý do cho quyết định này.' : 'Nhập lý do xử lý tài khoản.')
    if (action === 'banned' && !confirmed) return setError('Bạn cần xác nhận quyết định cấm tài khoản.')
    if (isWarning && !message.trim()) return setError('Nhập nội dung cảnh báo.')
    const request: Submission = {
      id: user.id,
      action,
      time: now,
      reason,
      role: report ? 'MODERATOR' : 'ADMIN',
      operator: operator?.displayName || operator?.username || operator?.subject,
      reportId: report?.id,
      ...(isWarning && { warning: { level, message: message.trim(), evidence: reference.trim() } }),
      ...(temporary && { until: length === 'custom' ? end : now + Number(length) * day }),
      ...(action === 'restricted' && { permissions: selected }),
      ...(action === 'approve' && { restore }),
    }
    dispatch(moderate({ request, initial: user.record }))
    done(
      isWarning
        ? 'Đã gửi cảnh báo trong ứng dụng cho ' + user.name + '.'
        : isAppeal
          ? (action === 'approve' ? 'Đã chấp nhận khiếu nại' : 'Đã từ chối khiếu nại') +
            (restore ? ' và khôi phục tài khoản.' : '.')
          : 'Đã cập nhật trạng thái của ' + user.name + '.'
    )
  }
  return (
    <UserDialog title={title} close={close} icon={actionIcons[action]} variant={'um-' + action}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
        onChange={() => setError('')}
      >
        <div className="um-body">
          <div className="um-recipient">
            <UserIdentity user={user} />
            <UserBadge status={user.status} />
          </div>
          {isWarning ? (
            <>
              <div className="um-fields">
                <label>
                  Lý do cảnh báo
                  <select value={reason} onChange={(event) => setReason(event.target.value)}>
                    {reasons.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Mức cảnh báo
                  <select value={level} onChange={(event) => setLevel(event.target.value)}>
                    {levels.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                Nội dung cảnh báo
                <textarea rows={5} value={message} onChange={(e) => setEdited(e.target.value)} maxLength={1200} />
              </label>
              {edited !== undefined && (
                <button type="button" className="um-text" onClick={() => setEdited(undefined)}>
                  Dùng lại nội dung mẫu theo lý do
                </button>
              )}
              <label>
                Tham chiếu bằng chứng (không bắt buộc)
                <input
                  type="text"
                  placeholder="Mã báo cáo hoặc liên kết đến nội dung công khai"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                />
              </label>
              <div className="um-delivery">
                <Icon name="bell" />
                <span>Thông báo trong ứng dụng</span>
                <strong>
                  <Icon name="check" />
                  Đã bật
                </strong>
              </div>
            </>
          ) : (
            <>
              {action === 'restricted' && (
                <>
                  <p>Người dùng vẫn đăng nhập được và sử dụng các tính năng không bị hạn chế.</p>
                  <fieldset>
                    <legend>Quyền cần hạn chế</legend>
                    {permissions.map((name) => (
                      <label className="um-check" key={name}>
                        <input
                          type="checkbox"
                          checked={selected.includes(name)}
                          onChange={(event) =>
                            setSelected(event.target.checked ? [...selected, name] : selected.filter((v) => v !== name))
                          }
                        />
                        {name}
                      </label>
                    ))}
                  </fieldset>
                </>
              )}
              {action === 'suspended' && (
                <p className="um-note">Người dùng sẽ không thể truy cập GoWhere trong thời gian tạm khóa.</p>
              )}
              {action === 'banned' && (
                <p className="um-note um-critical">
                  Người dùng sẽ mất quyền truy cập GoWhere vô thời hạn. Chỉ quản trị viên mới có thể khôi phục tài khoản
                  này.
                </p>
              )}
              {(action === 'restore' || action === 'lift') && (
                <p>
                  {action === 'restore'
                    ? 'Người dùng sẽ có thể đăng nhập và sử dụng lại GoWhere.'
                    : 'Các quyền đang bị hạn chế sẽ được mở lại ngay.'}{' '}
                  Lịch sử xử lý vẫn được giữ lại.
                </p>
              )}
              {temporary && (
                <>
                  <label>
                    Thời hạn
                    <select value={length} onChange={(e) => setLength(e.target.value)}>
                      {durations.map((n) => (
                        <option key={n} value={n}>
                          {n === 1 ? '24 giờ' : n + ' ngày'}
                        </option>
                      ))}
                      <option value="custom">Tùy chỉnh</option>
                    </select>
                  </label>
                  {length === 'custom' && (
                    <label>
                      Thời điểm kết thúc
                      <input
                        type="datetime-local"
                        value={custom}
                        min={dateValue(start)}
                        onChange={(e) => setCustom(e.target.value)}
                      />
                    </label>
                  )}
                  <div className="um-dates">
                    <span>
                      Hiệu lực<strong>{formatTime(start)}</strong>
                    </span>
                    <Icon name="arrow" />
                    <span>
                      Hết hạn<strong>{Number.isFinite(end) ? formatTime(end) : 'Chưa chọn'}</strong>
                    </span>
                  </div>
                </>
              )}
              {isAppeal && appeal && (
                <div className="um-note">
                  <strong>
                    {actionNames[appeal.status]} · {formatTime(appeal.time)}
                  </strong>
                  <p>{appeal.reason}</p>
                </div>
              )}
              {action === 'approve' &&
                (canDecide(user.record, user.id) ? (
                  <label className="um-check">
                    <input type="checkbox" checked={restore} onChange={(e) => setRestore(e.target.checked)} />
                    {user.status === 'restricted' ? 'Gỡ hạn chế và khôi phục các quyền' : 'Khôi phục tài khoản ngay'}
                  </label>
                ) : (
                  <p>
                    Trạng thái tài khoản đã thay đổi sau khi gửi khiếu nại. Quyết định này sẽ giữ nguyên trạng thái hiện
                    tại.
                  </p>
                ))}
              <label>
                {isAppeal ? 'Lý do quyết định' : action === 'banned' ? 'Lý do cấm chi tiết' : 'Lý do xử lý'}
                <textarea
                  rows={3}
                  placeholder="Ghi rõ căn cứ để lưu vào lịch sử xử lý"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              {action === 'banned' && (
                <label className="um-check">
                  <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                  Tôi xác nhận cấm vĩnh viễn tài khoản @{user.username}.
                </label>
              )}
            </>
          )}
          {error && (
            <p className="um-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <footer>
          <button type="button" className="um-btn" onClick={close}>
            Hủy
          </button>
          <button
            className={'um-btn ' + (destructive ? 'danger' : 'primary')}
            disabled={action === 'banned' && (!confirmed || !reason.trim())}
            type="submit"
          >
            {isWarning && <Icon name="send" />}
            {action === 'banned' ? 'Xác nhận cấm vĩnh viễn' : title}
          </button>
        </footer>
      </form>
    </UserDialog>
  )
}
