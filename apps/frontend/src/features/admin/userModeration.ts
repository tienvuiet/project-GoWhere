import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { sessionEnded, sessionStarted } from '../auth/authSlice'

export const userStatuses = {
  active: 'Đang hoạt động',
  restricted: 'Bị hạn chế',
  suspended: 'Tạm khóa',
  banned: 'Cấm vĩnh viễn',
} as const
export type UserStatus = keyof typeof userStatuses
export const reasons = [
  'Spam đánh giá',
  'Nội dung không phù hợp',
  'Mạo danh',
  'Quấy rối',
  'Quảng cáo trái phép',
  'Vi phạm quy tắc cộng đồng khác',
]
export const levels = ['Cảnh báo lần đầu', 'Cảnh báo lần hai', 'Cảnh báo cuối cùng']
export const permissions = ['Đăng đánh giá', 'Tải ảnh lên', 'Bình luận công khai', 'Tạo nhóm', 'Gửi lời mời vào nhóm']
export const actionNames = {
  warn: 'Gửi cảnh báo',
  restricted: 'Hạn chế quyền',
  suspended: 'Tạm khóa tài khoản',
  banned: 'Cấm vĩnh viễn',
  restore: 'Khôi phục tài khoản',
  lift: 'Gỡ hạn chế',
  approve: 'Chấp nhận khiếu nại',
  reject: 'Từ chối khiếu nại',
}
export type Action = keyof typeof actionNames
export type Warning = { level: string; message: string; evidence: string }
export type Entry = {
  title: string
  time: number
  actor: string
  reason: string
  outcome: string
  warning?: Warning
}
type Decision = { approved: boolean; note: string; restored: boolean }
export type AccountChange = {
  status: UserStatus
  warnings: number
  history: Entry[]
  permissions?: string[]
  until?: number
  decision?: Decision
}
export type Changes = Record<number, AccountChange | undefined>
export type Submission = {
  id: number
  action: Action
  reason: string
  time: number
  role: 'ADMIN' | 'MODERATOR'
  permissions?: string[]
  until?: number
  warning?: Warning
  restore?: boolean
  operator?: string
  reportId?: number
}
export const day = 86400000
const start = Date.now()
export const appeals = [
  {
    id: 128429,
    status: 'restricted',
    reason: 'Mình đăng lại đánh giá do kết nối bị gián đoạn. Mình đã gỡ bản trùng, mong được mở lại quyền đăng bài.',
    time: start - 35 * 60000,
  },
  {
    id: 128428,
    status: 'suspended',
    reason: 'Ảnh mình đăng là ảnh tự chụp tại quán. Nhờ đội ngũ kiểm tra lại nguồn ảnh và mở tài khoản.',
    time: start - 3 * 3600000,
  },
  {
    id: 128427,
    status: 'banned',
    reason: 'Tài khoản của mình bị truy cập trái phép. Mình đã đổi mật khẩu và muốn được xem xét lại.',
    time: start - day,
  },
] as const
export const assignedAccounts: Record<number, number | undefined> = { 1: 128429, 2: 128426 }
export const formatTime = (t: number) =>
  new Date(t).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })

export function initialRecord(id: number, status: UserStatus, warnings: number): AccountChange {
  const history: Entry[] = []
  const appeal = appeals.find((a) => a.id === id)
  if (appeal)
    history.push({
      title: 'Gửi khiếu nại',
      time: appeal.time,
      actor: 'Người dùng',
      reason: appeal.reason,
      outcome: 'Chờ xem xét',
    })
  const until = status === 'restricted' || status === 'suspended' ? start + 4 * day : undefined
  const limits = status === 'restricted' ? permissions.slice(0, 2) : undefined
  if (status !== 'active')
    history.push({
      title: actionNames[status],
      time: start - 3 * day,
      actor: 'Quản trị viên',
      reason:
        status === 'restricted'
          ? 'Đăng nhiều đánh giá trùng lặp'
          : status === 'suspended'
            ? 'Hình ảnh vi phạm quy tắc cộng đồng'
            : 'Mạo danh và đăng quảng cáo trái phép nhiều lần',
      outcome: until
        ? (limits ? 'Hạn chế đăng đánh giá và tải ảnh' : 'Tạm ngừng truy cập') + ' đến ' + formatTime(until)
        : 'Ngừng quyền truy cập vĩnh viễn',
    })
  for (let i = warnings; i > 0; i--)
    history.push({
      title: actionNames.warn,
      time: start - (5 + warnings - i) * day,
      actor: 'Kiểm duyệt viên',
      reason: status === 'suspended' ? reasons[1]! : status === 'banned' ? reasons[4]! : reasons[0]!,
      outcome: levels[Math.min(i - 1, 2)] + ' · Đã thông báo trong ứng dụng',
    })
  return { status, warnings, history, permissions: limits, until }
}

export function canDecide(record: AccountChange, id: number) {
  const appeal = appeals.find((a) => a.id === id)
  return (
    !!appeal &&
    !record.decision &&
    record.status === appeal.status &&
    !record.history.some((h) => h.time > appeal.time && h.title !== actionNames.warn)
  )
}

const empty: Changes = {}
const moderation = createSlice({
  name: 'userModeration',
  initialState: empty,
  reducers: {
    moderate(state, { payload }: { payload: { request: Submission; initial: AccountChange } }) {
      const { request: s, initial } = payload
      const { id, action, role, time, warning, reason } = s
      const current = state[id] ?? initial
      if (!reason.trim()) return
      if (role !== 'ADMIN' && (action !== 'warn' || !s.reportId || assignedAccounts[s.reportId] !== id)) return
      const row = { ...current }
      let outcome = ''
      if (action === 'warn') {
        if (!warning?.message.trim() || current.status === 'banned') return
        row.warnings++
        outcome = warning.level + ' · Đã gửi thông báo trong ứng dụng'
      } else if (action === 'approve' || action === 'reject') {
        if (current.decision || !appeals.some((a) => a.id === id)) return
        const restored = action === 'approve' && !!s.restore && canDecide(current, id)
        row.decision = { approved: action === 'approve', note: reason, restored }
        if (restored) row.status = 'active'
        outcome = restored ? 'Đã khôi phục quyền truy cập' : 'Giữ nguyên trạng thái tài khoản'
      } else if (action === 'restore' || action === 'lift') {
        if (action === 'lift' ? current.status !== 'restricted' : !['suspended', 'banned'].includes(current.status))
          return
        row.status = 'active'
        outcome = 'Tài khoản hoạt động bình thường'
      } else {
        if (current.status === 'banned' || (current.status === 'suspended' && action !== 'banned')) return
        if (action === 'restricted' && !s.permissions?.length) return
        if (action !== 'banned' && (!s.until || s.until <= time)) return
        row.status = action
        row.permissions = action === 'restricted' ? s.permissions : undefined
        row.until = s.until
        outcome =
          action === 'banned'
            ? 'Ngừng truy cập vĩnh viễn'
            : (row.permissions ? 'Hạn chế các quyền ' + row.permissions.join(', ') : 'Tạm ngừng truy cập') +
              ' đến ' +
              formatTime(s.until!)
      }
      if (row.status === 'active') {
        row.permissions = undefined
        row.until = undefined
      }
      const roleLabel = role === 'ADMIN' ? 'Quản trị viên' : 'Kiểm duyệt viên'
      const entry: Entry = {
        title: actionNames[action],
        reason: reason.trim(),
        time,
        outcome,
        warning,
        actor: s.operator ? roleLabel + ' · ' + s.operator : roleLabel,
      }
      row.history = [entry, ...current.history]
      state[id] = row
    },
    expire(state, { payload: time }: PayloadAction<number>) {
      for (const row of Object.values(state)) {
        if (!row?.until || row.until > time) continue
        row.history.unshift({
          title: row.status === 'restricted' ? actionNames.lift : actionNames.restore,
          reason: 'Đã hết thời hạn',
          actor: 'Hệ thống',
          time: row.until,
          outcome: 'Tài khoản hoạt động bình thường',
        })
        row.status = 'active'
        row.permissions = undefined
        row.until = undefined
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(sessionEnded, () => empty).addCase(sessionStarted, () => empty)
  },
})
export const { moderate, expire } = moderation.actions
export const moderationReducer = moderation.reducer
