import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { selectAccessToken, sessionEnded, useCurrentUserQuery } from '../auth'
import type { CurrentUser } from '../auth'
import { useLogoutMutation } from '../auth/api/authApi'
import { HomeBrand, HomeIcon } from './HomeGraphics'
import './home-page.css'

const navigation = [
  { label: 'Trang chủ', href: '#trang-chu', icon: 'home' },
  { label: 'Khám phá', href: '#kham-pha', icon: 'search' },
  { label: 'Kế hoạch', href: '#ke-hoach', icon: 'calendar' },
  { label: 'Cộng đồng', href: '#cong-dong', icon: 'users' },
] as const

export function accountName(user: CurrentUser) {
  return user.displayName?.trim() || user.username?.trim() || user.email?.split('@')[0] || user.subject
}

export function UserAvatar({ src }: { src?: string }) {
  const [failed, setFailed] = useState<string>()
  return src && src !== failed
    ? <img className="home-avatar account-photo" src={src} alt="" onError={() => setFailed(src)} />
    : <span className="home-avatar" aria-hidden="true" />
}

function AccountMenu({ user, avatar }: { user?: CurrentUser; avatar?: string }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [logout, { isLoading }] = useLogoutMutation()
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function dismiss(event: Event) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  async function signOut() {
    await logout()
    dispatch(sessionEnded())
    void navigate('/', { replace: true })
  }

  return <div className="account-menu" ref={container}>
    <button type="button" className="account-trigger" aria-label="Menu tài khoản" aria-expanded={open}
      ref={trigger} onClick={() => setOpen(!open)}>
      <UserAvatar src={avatar || user?.avatarUrl} /><HomeIcon name="down" />
    </button>
    {open && <div className="account-dropdown">
      {user && <div><strong>{accountName(user)}</strong><small>{user.email || user.username}</small></div>}
      <Link to="/account" onClick={() => setOpen(false)}><HomeIcon name="user" />Thông tin cá nhân</Link>
      <button type="button" onClick={signOut} disabled={isLoading}>
        <HomeIcon name="logout" />{isLoading ? 'Đang đăng xuất…' : 'Đăng xuất'}
      </button>
    </div>}
  </div>
}

export function HomeHeader({ avatar }: { avatar?: string }) {
  const token = useAppSelector(selectAccessToken)
  const { data: user } = useCurrentUserQuery(undefined, { skip: !token })
  const { pathname } = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [unread, setUnread] = useState(true)
  const [notifications, setNotifications] = useState(false)

  return <header className="home-header">
    <div className="home-wrap home-header-inner">
      <Link to="/#trang-chu" aria-label="GoWhere – Trang chủ"><HomeBrand /></Link>
      <nav id="home-navigation" className={mobileMenuOpen ? 'home-nav home-nav-open' : 'home-nav'} aria-label="Điều hướng chính">
        {navigation.map(({ label, href, icon }) => <Link key={href} to={`/${href}`}
          aria-current={pathname === '/' && icon === 'home' ? 'page' : undefined}
          onClick={() => setMobileMenuOpen(false)}><HomeIcon name={icon} />{label}</Link>)}
      </nav>
      <div className="home-header-actions" onClick={() => setMobileMenuOpen(false)}>
        <button type="button" className="home-icon-button home-notification" aria-label={unread ? 'Thông báo mới' : 'Thông báo'}
          onClick={() => { setUnread(false); setNotifications(true) }}>
          <HomeIcon name="bell" />{unread && <span />}
        </button>
        {token ? <AccountMenu user={user} avatar={avatar} /> : <>
          <Link className="home-button home-button-outline" to="/login">Đăng nhập</Link>
          <Link className="home-button home-button-primary" to="/register">Đăng ký</Link>
        </>}
        <button type="button" className="home-icon-button home-menu-toggle" aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
          aria-expanded={mobileMenuOpen} aria-controls="home-navigation"
          onClick={(event) => { event.stopPropagation(); setMobileMenuOpen(!mobileMenuOpen) }}>
          <HomeIcon name={mobileMenuOpen ? 'close' : 'menu'} />
        </button>
      </div>
    </div>
    {notifications && <HomeDialog title="Thông báo" onClose={() => setNotifications(false)}>
      <p>Chào mừng bạn đến GoWhere! Hãy khám phá các địa điểm hoặc thử bình chọn trong kế hoạch mẫu.</p>
    </HomeDialog>}
  </header>
}

export function HomeDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])

  return <dialog ref={dialog} className="home-dialog" aria-labelledby="home-dialog-title"
    onCancel={(event) => { event.preventDefault(); onClose() }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="home-dialog-content">
      <div className="home-dialog-heading">
        <h2 id="home-dialog-title">{title}</h2>
        <button type="button" className="home-icon-button" onClick={onClose} aria-label="Đóng"><HomeIcon name="close" /></button>
      </div>
      {children}
    </div>
  </dialog>
}
