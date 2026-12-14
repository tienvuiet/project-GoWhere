import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { AdminIcon } from './AdminIcon'
import { AuthIcon } from '../auth/pages/AuthGraphics'
import type { AdminIconName } from './AdminIcon'
import type { Tone } from './adminSamples'
import './admin-overview.css'

export const adminInfo = {
  security: { title: 'Sự cố bảo mật', description: 'Bản xem trước chưa có dữ liệu sự cố bảo mật.' },
  roles: { title: 'Vai trò & quyền', description: 'Quyền xem và thao tác trên thông tin tài khoản được cấp theo vai trò quản trị.' },
  settings: { title: 'Cấu hình hệ thống', description: 'Cấu hình hệ thống được quản lý ở một màn hình riêng.' },
  profile: { title: 'Hồ sơ quản trị', description: 'Admin là tài khoản minh họa trong khu vực quản trị GoWhere.' },
} as const

export type AdminInfoPanel = keyof typeof adminInfo

export type AdminNavigationItem = { label: string; icon: AdminIconName } & (
  { path: string } | { target: string } | { panel: AdminInfoPanel }
)

export const moderationNav = { label: 'Kiểm duyệt công khai', icon: 'shield', target: 'admin-moderation' } as const

export const adminNavigation: AdminNavigationItem[] = [
  { label: 'Tổng quan', icon: 'home', path: '/admin' },
  { label: 'Quản lý người dùng', icon: 'users', path: '/admin/users' },
  { label: 'Quản lý địa điểm', icon: 'pin', path: '/admin/places' },
  moderationNav,
  { label: 'Nhóm', icon: 'group', target: 'admin-groups' },
  { label: 'Yêu cầu quyền riêng tư', icon: 'lock', target: 'admin-privacy' },
  { label: 'Sự cố bảo mật', icon: 'shield', panel: 'security' },
  { label: 'Vai trò & quyền', icon: 'layers', panel: 'roles' },
  { label: 'Nhật ký kiểm toán', icon: 'log', target: 'admin-activity' },
  { label: 'Cấu hình hệ thống', icon: 'settings', panel: 'settings' },
]

export const placeLinks = [
  ['', 'Danh sách địa điểm'], ['categories', 'Quản lý danh mục'],
  ['reports', 'Báo cáo địa điểm'], ['sources', 'Nguồn dữ liệu'],
] as const

export const placeNavigation: AdminNavigationItem[] = [
  { label: 'Tổng quan', icon: 'home', path: '/admin' },
  { label: 'Quản lý người dùng', icon: 'users', path: '/admin/users' },
  { label: 'Quản lý địa điểm', icon: 'pin', path: '/admin/places' },
  { ...moderationNav, label: 'Kiểm duyệt nội dung' },
  { label: 'Thống kê', icon: 'bars', target: 'admin-growth-title' },
  { label: 'Nhật ký hệ thống', icon: 'log', target: 'admin-activity' },
  { label: 'Cài đặt', icon: 'settings', panel: 'settings' },
]

export function searchable(value: string) {
  return value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
}

export function AdminSidebar({ open, onClose, onSelect, items }: {
  items?: AdminNavigationItem[]
  open: boolean
  onClose: () => void
  onSelect: (item: AdminNavigationItem) => void
}) {
  const { pathname } = useLocation()
  const places = pathname.startsWith('/admin/places')
  const [expanded, setExpanded] = useState(true)
  const section = placeLinks.find(([key]) => key && pathname === '/admin/places/' + key)?.[0] ?? ''
  return <>
    {open && <button className="admin-nav-backdrop" type="button" aria-label="Đóng điều hướng" onClick={onClose} />}
    <aside className={`admin-sidebar${open ? ' is-open' : ''}`} id="admin-navigation">
      <Link to="/admin" className="admin-brand" aria-label="GoWhere Admin" onClick={onClose}>
        <AuthIcon name="pin" /><span>GoWhere<span className="admin-brand-role">Admin</span></span>
      </Link>
      <nav aria-label="Điều hướng quản trị">
        {(items ?? (places ? placeNavigation : adminNavigation)).map((item) => {
          const label = <><AdminIcon name={item.icon} /><span>{item.label}</span></>
          if (places && 'path' in item && item.path === '/admin/places') return <div key={item.path}>
            <button className="admin-nav-item pl-parent" type="button" aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}>{label}<AdminIcon name="chevron" /></button>
            {expanded && <div className="pl-subnav">{placeLinks.map(([key, name]) =>
              <Link key={key} to={item.path + (key ? '/' + key : '')} aria-current={section === key ? 'page' : undefined} onClick={onClose}>{name}</Link>)}</div>}
          </div>
          return 'path' in item
            ? <NavLink key={item.label} to={item.path} end className="admin-nav-item" onClick={onClose}>{label}</NavLink>
            : <button key={item.label} className="admin-nav-item" type="button" onClick={() => onSelect(item)}>{label}</button>
        })}
      </nav>
      <img className="admin-sidebar-art" src="/images/admin-city.svg" alt="" width="225" height="264" />
    </aside>
  </>
}

export function IconTile({ icon, tone }: { icon: AdminIconName; tone: Tone }) {
  return <span className={`admin-icon-tile admin-tone-${tone}`}><AdminIcon name={icon} /></span>
}

export function AdminDialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return <dialog ref={dialog} className="admin-dialog" onClose={onClose} aria-labelledby={titleId}>
    <div className="admin-panel-heading">
      <h2 id={titleId}>{title}</h2>
      <button className="admin-icon-button" type="button" aria-label="Đóng" onClick={() => dialog.current?.close()}><AdminIcon name="close" /></button>
    </div>
    {children}
  </dialog>
}

export type AdminToolbarMenu = 'alerts' | 'profile'

export function AdminToolbarActions({ menu, onMenu, onProfile, children }: {
  menu: string | null
  onMenu: (menu: AdminToolbarMenu | null) => void
  onProfile: () => void
  children: ReactNode
}) {
  const [unread, setUnread] = useState(true)

  return <>
    <div className="admin-toolbar-item" onBlur={(event) => {
      if (menu === 'alerts' && !event.currentTarget.contains(event.relatedTarget)) onMenu(null)
    }}>
      <button className="admin-icon-button admin-bell" type="button" aria-label="Thông báo" aria-expanded={menu === 'alerts'}
        onClick={() => { onMenu(menu === 'alerts' ? null : 'alerts'); setUnread(false) }}>
        <AdminIcon name="bell" />{unread && <span aria-hidden="true" />}
      </button>
      {menu === 'alerts' && <div className="admin-popover admin-toolbar-popover"><h3>Thông báo</h3>{children}</div>}
    </div>
    <div className="admin-toolbar-item" onBlur={(event) => {
      if (menu === 'profile' && !event.currentTarget.contains(event.relatedTarget)) onMenu(null)
    }}>
      <button className="admin-profile" type="button" aria-label="Tài khoản Admin" aria-expanded={menu === 'profile'}
        onClick={() => onMenu(menu === 'profile' ? null : 'profile')}>
        <svg className="admin-avatar" viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="22" fill="#76d9bc" />
          <path fill="#00a469" d="M7 38c3-7 9-7 15-8s13 2 15 8a22 22 0 0 1-30 0Z" />
          <path fill="#ffbf99" d="M18 25v7q4 5 8 0v-7" />
          <path fill="#ffd1af" d="M13 18q-4-2-2 4l3 2q2 6 8 6t8-6l3-2q2-6-2-4V9H13Z" />
          <path fill="#122033" d="M13 21c-2-8-3-14 3-14 3-5 14-2 16 3l-1 11-2-8q-6 3-14 0Z" />
          <path d="M18 18v2m8-2v2" stroke="#172231" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M20 24q2 2 4 0" stroke="#bf614c" fill="none" strokeLinecap="round" />
        </svg><span>Admin</span><AdminIcon name="chevron" />
      </button>
      {menu === 'profile' && <div className="admin-popover admin-toolbar-popover admin-profile-popover">
        <button type="button" onClick={onProfile}><AdminIcon name="user" />Hồ sơ quản trị</button>
        <Link to="/account">Tài khoản của tôi</Link>
        <Link to="/"><AdminIcon name="home" />Về GoWhere</Link>
      </div>}
    </div>
  </>
}
