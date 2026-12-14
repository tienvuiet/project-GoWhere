import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAppDispatch, useAppSelector } from '../../app/hooks'
import { AdminIcon as Icon } from './AdminIcon'
import { AdminDialog, AdminSidebar, AdminToolbarActions, adminInfo, searchable } from './AdminShared'
import type { AdminInfoPanel, AdminNavigationItem, AdminToolbarMenu } from './AdminShared'
import { emptyFilters, findUsers, getUser } from './adminUserSamples'
import type { UserFilters } from './adminUserSamples'
import { appeals, expire } from './userModeration'
import type { Action, Changes } from './userModeration'
import { ActionDialog } from './UserActions'
import { UserDrawer } from './UserDrawer'
import type { UserTab } from './UserDrawer'
import { AppealTable, Filters, UserMetrics, UserTable } from './UserTables'
import './admin-users.css'

export const userNavigation: AdminNavigationItem[] = [
  { label: 'Tổng quan', icon: 'home', path: '/admin' },
  { label: 'Quản lý người dùng', icon: 'users', path: '/admin/users' },
  { label: 'Kiểm duyệt nội dung', icon: 'shield', path: '/moderator' },
  { label: 'Quản lý địa điểm', icon: 'pin', path: '/admin/places' },
  { label: 'Quản lý báo cáo', icon: 'flag', target: 'admin-moderation' },
  { label: 'Cài đặt hệ thống', icon: 'settings', panel: 'settings' },
]

function Header({ changes, open, pending }: { changes: Changes; open: (id: number) => void; pending: number }) {
  const navigate = useNavigate()
  const [navOpen, setNavOpen] = useState(false)
  const [menu, setMenu] = useState<'search' | AdminToolbarMenu | null>(null)
  const [panel, setPanel] = useState<AdminInfoPanel>()
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (document.querySelector('dialog[open]')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        search.current?.focus()
      }
      if (e.key === 'Escape') {
        setMenu(null)
        setNavOpen(false)
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [])
  const term = searchable(query.trim())
  const matches = useMemo(
    () => (term ? findUsers({ ...emptyFilters, query: term }, changes, 5).map((id) => getUser(id, changes)) : []),
    [changes, term]
  )
  const functions = term ? userNavigation.filter((item) => searchable(item.label).includes(term)) : []
  function reset() {
    setNavOpen(false)
    setMenu(null)
    setQuery('')
  }
  function select(item: AdminNavigationItem) {
    reset()
    if ('panel' in item) setPanel(item.panel)
    else void navigate('path' in item ? item.path : '/admin#' + item.target)
  }
  function show(id: number) {
    reset()
    open(id)
  }
  return (
    <>
      <AdminSidebar open={navOpen} onClose={reset} onSelect={select} items={userNavigation} />
      <div className="admin-topbar">
        <button
          className="admin-icon-button admin-menu-toggle"
          type="button"
          aria-label="Mở điều hướng"
          aria-controls="admin-navigation"
          aria-expanded={navOpen}
          onClick={() => setNavOpen(!navOpen)}
        >
          <Icon name="menu" />
        </button>
        <form
          className="admin-search"
          onSubmit={(e) => {
            e.preventDefault()
            if (matches[0]) show(matches[0].id)
            else if (functions[0]) select(functions[0])
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null)
          }}
        >
          <Icon name="search" />
          <input
            ref={search}
            type="search"
            aria-label="Tìm nhanh trong hệ thống"
            placeholder="Tìm kiếm chức năng, người dùng..."
            value={query}
            onFocus={() => setMenu('search')}
            onChange={(e) => {
              setQuery(e.target.value)
              setMenu('search')
            }}
          />
          <kbd>Ctrl + K</kbd>
          {term && menu === 'search' && (
            <div className="admin-popover admin-search-results">
              {matches.map((u) => (
                <button key={u.id} type="button" onClick={() => show(u.id)}>
                  <Icon name="user" />
                  {u.name} · #{u.id}
                </button>
              ))}
              {functions.map((item) => (
                <button key={item.label} type="button" onClick={() => select(item)}>
                  <Icon name={item.icon} />
                  {item.label}
                </button>
              ))}
              {!matches.length && !functions.length && <p role="status">Không tìm thấy kết quả.</p>}
            </div>
          )}
        </form>
        <div className="admin-toolbar">
          <AdminToolbarActions
            menu={menu}
            onMenu={setMenu}
            onProfile={() => {
              setMenu(null)
              setPanel('profile')
            }}
          >
            <Link to="/admin/users?view=appeals" onClick={reset}>
              <Icon name="inbox" />
              {pending} khiếu nại chờ xem xét
            </Link>
            <Link to="/admin#admin-moderation" onClick={reset}>
              <Icon name="flag" />
              Xem hàng đợi kiểm duyệt
            </Link>
          </AdminToolbarActions>
        </div>
      </div>
      {panel && (
        <AdminDialog title={adminInfo[panel].title} onClose={() => setPanel(undefined)}>
          <p>{adminInfo[panel].description}</p>
        </AdminDialog>
      )}
    </>
  )
}

export function Component() {
  const dispatch = useAppDispatch()
  const changes = useAppSelector((state) => state.userModeration)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const reviewing = params.get('view') === 'appeals'
  const [filters, setFilters] = useState(emptyFilters)
  const [page, setPage] = useState(1)
  const [selection, setSelection] = useState<{ id: number; tab: UserTab }>()
  const [action, setAction] = useState<Action>()
  const [notice, setNotice] = useState('')
  const user = selection && getUser(selection.id, changes)
  const pending = appeals.filter((a) => !changes[a.id]?.decision).length
  const title = reviewing ? 'Khiếu nại người dùng' : 'Quản lý người dùng'
  useEffect(() => {
    const check = () => dispatch(expire(Date.now()))
    check()
    const timer = setInterval(check, 30000)
    return () => clearInterval(timer)
  }, [dispatch])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 3500)
    return () => clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    setSelection(undefined)
    setAction(undefined)
  }, [reviewing])
  function change(next: UserFilters) {
    setFilters(next)
    setPage(1)
  }
  function selectMetric(key: string) {
    if (key === 'reports') {
      void navigate('/admin#admin-moderation')
      return
    }
    change({ ...emptyFilters, status: key === 'users' ? '' : key })
  }
  function open(id: number, tab: UserTab = 'profile') {
    setNotice('')
    setSelection({ id, tab })
  }
  return (
    <div className="admin-page um-page">
      <title>{title + ' · GoWhere'}</title>
      <Header changes={changes} open={open} pending={pending} />
      <main className="admin-main um-main">
        <nav aria-label="Vị trí trang" className="um-crumb">
          <Link to="/admin">
            <Icon name="home" />
            Tổng quan
          </Link>
          <span>/</span>
          {reviewing && (
            <>
              <Link to="/admin/users">Quản lý người dùng</Link>
              <span>/</span>
            </>
          )}
          <strong aria-current="page">{title}</strong>
        </nav>
        <header className="um-heading">
          <div>
            <h1>{title}</h1>
            <p>
              {reviewing
                ? 'Xem xét yêu cầu khôi phục tài khoản và quyền sử dụng GoWhere.'
                : 'Quản lý tài khoản, cảnh báo và giới hạn quyền của người dùng trên GoWhere.'}
            </p>
          </div>
          {reviewing ? (
            <Link className="um-btn" to="/admin/users">
              <Icon name="previous" />
              Danh sách người dùng
            </Link>
          ) : (
            <Link className="um-btn primary" to="?view=appeals">
              <Icon name="inbox" />
              Khiếu nại{pending > 0 && <span>{pending}</span>}
            </Link>
          )}
        </header>
        {reviewing ? (
          <AppealTable changes={changes} open={(id) => open(id, 'appeal')} />
        ) : (
          <>
            <UserMetrics changes={changes} select={selectMetric} />
            <section className="um-panel" aria-label="Quản lý tài khoản">
              <Filters value={filters} onChange={change} />
              <UserTable filters={filters} changes={changes} page={page} setPage={setPage} open={open} />
            </section>
          </>
        )}
      </main>
      {user && selection && (
        <UserDrawer
          key={user.id}
          user={user}
          initialTab={selection.tab}
          act={(a) => {
            setNotice('')
            setAction(a)
          }}
          close={() => setSelection(undefined)}
          notice={notice}
        />
      )}
      {user && action && (
        <ActionDialog
          action={action}
          user={user}
          close={() => setAction(undefined)}
          done={(message) => {
            setAction(undefined)
            setNotice(message)
          }}
        />
      )}
    </div>
  )
}
