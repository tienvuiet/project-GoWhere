import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { AdminIcon as Icon } from '../AdminIcon'
import { AdminSidebar, AdminToolbarActions, adminInfo, placeLinks, placeNavigation, searchable } from '../AdminShared'
import type { AdminNavigationItem, AdminInfoPanel } from '../AdminShared'
import { initialCategories, initialSources, root, samplePlaces, sampleReports } from './model'
import type { Place } from './model'
import { ActionDialog, Context, Dialog, Empty } from './shared'
import type { Action, Workspace } from './shared'
import { PlaceList } from './PlaceList'
import { PlaceDetail } from './PlaceDetail'
import { PlaceForm } from './PlaceForm'
import { Categories, Sources } from './Catalog'
import { Reports } from './Reports'
import './places.css'

function Header({ places }: { places: Place[] }) {
  const navigate = useNavigate()
  const [nav, setNav] = useState(false)
  const [panel, setPanel] = useState<AdminInfoPanel>()
  const [menu, setMenu] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault()
        input.current?.focus()
      }
      if (e.key === 'Escape') {
        setMenu(null)
        setNav(false)
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])
  function select(item: AdminNavigationItem) {
    setNav(false)
    setQuery('')
    setMenu(null)
    if ('panel' in item) setPanel(item.panel)
    else void navigate('path' in item ? item.path : '/admin#' + item.target)
  }
  const term = searchable(query.trim())
  const results: AdminNavigationItem[] = term
    ? [
        ...placeNavigation,
        ...placeLinks.slice(1).map(([key, label]) => ({ label, path: root + '/' + key, icon: 'layers' as const })),
        ...places
          .filter((p) => searchable(p.name).includes(term))
          .slice(0, 4)
          .map((p) => ({ label: p.name, icon: 'pin' as const, path: root + '/' + p.id })),
      ].filter((item) => searchable(item.label).includes(term))
    : []
  return (
    <>
      <AdminSidebar open={nav} onClose={() => setNav(false)} onSelect={select} />
      <div className="admin-topbar">
        <button
          className="admin-icon-button admin-menu-toggle"
          aria-label="Mở điều hướng"
          aria-controls="admin-navigation"
          aria-expanded={nav}
          onClick={() => setNav(!nav)}
        >
          <Icon name="menu" />
        </button>
        <form
          className="admin-search"
          onSubmit={(e) => {
            e.preventDefault()
            if (results[0]) select(results[0])
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setMenu(null)
          }}
        >
          <Icon name="search" />
          <input
            ref={input}
            type="search"
            aria-label="Tìm nhanh trong hệ thống"
            placeholder="Tìm kiếm chức năng, địa điểm, báo cáo..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setMenu('search')
            }}
            onFocus={() => setMenu('search')}
          />
          <kbd>Ctrl + K</kbd>
          {term && menu === 'search' && (
            <div className="admin-popover admin-search-results">
              {results.map((item) => (
                <button key={item.label} type="button" onClick={() => select(item)}>
                  <Icon name={item.icon} />
                  {item.label}
                </button>
              ))}
              {!results.length && <p role="status">Không tìm thấy kết quả.</p>}
            </div>
          )}
        </form>
        <div className="admin-toolbar">
          <AdminToolbarActions
            menu={menu}
            onMenu={setMenu}
            onProfile={() => {
              setPanel('profile')
              setMenu(null)
            }}
          >
            <Link to={root + '/reports'} onClick={() => setMenu(null)}>
              <Icon name="flag" />
              Xem báo cáo địa điểm
            </Link>
          </AdminToolbarActions>
        </div>
      </div>
      {panel && (
        <Dialog title={adminInfo[panel].title} close={() => setPanel(undefined)}>
          <p>{adminInfo[panel].description}</p>
        </Dialog>
      )}
    </>
  )
}

export function Component() {
  const { pathname } = useLocation()
  const [key, view] = pathname.slice(root.length + 1).split('/')
  const [places, setPlaces] = useState(samplePlaces)
  const [categories, setCategories] = useState(initialCategories)
  const [sources, setSources] = useState(initialSources)
  const [reports, setReports] = useState(() => sampleReports(places))
  const [modal, setModal] = useState<{ id: number; action: Action }>()
  const [toast, notify] = useState('')
  const place = places.find((p) => p.id === Number(key))
  const target = places.find((p) => p.id === modal?.id)
  const title =
    key === 'new'
      ? 'Thêm địa điểm'
      : place
        ? view === 'edit'
          ? 'Chỉnh sửa địa điểm'
          : place.name
        : (placeLinks.find(([path]) => path && path === key)?.[1] ?? 'Quản lý địa điểm')
  useEffect(() => {
    window.scrollTo(0, 0)
    setModal(undefined)
  }, [pathname])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => notify(''), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const save: Workspace['save'] = (p, action, change = '', reason = '') => {
    const time = Date.now()
    const updated = {
      ...p,
      updated: time,
      history: [{ action, change, reason, by: 'Quản trị viên', time }, ...p.history],
    }
    setPlaces((old) =>
      old.some((item) => item.id === p.id) ? old.map((item) => (item.id === p.id ? updated : item)) : [updated, ...old]
    )
    notify('Đã lưu thay đổi cho ' + p.name)
  }
  return (
    <Context.Provider
      value={{
        places,
        categories,
        sources,
        reports,
        setCategories,
        setSources,
        setReports,
        save,
        notify,
        request: (p, action) => setModal({ id: p.id, action }),
      }}
    >
      <div className="admin-page pl-page">
        <title>{title + ' · GoWhere'}</title>
        <Header key={pathname} places={places} />
        <main className="admin-main pl-main">
          <nav className="pl-crumb" aria-label="Vị trí trang">
            <Link to="/admin">
              <Icon name="home" />
              Tổng quan
            </Link>
            <span>/</span>
            {key && (
              <>
                <Link to={root}>Quản lý địa điểm</Link>
                <span>/</span>
              </>
            )}
            <strong aria-current="page">{title}</strong>
          </nav>
          {!key ? (
            <PlaceList />
          ) : key === 'categories' ? (
            <Categories />
          ) : key === 'sources' ? (
            <Sources />
          ) : key === 'reports' ? (
            <Reports />
          ) : key === 'new' || (place && view === 'edit') ? (
            <PlaceForm key={pathname} place={place} />
          ) : place ? (
            <PlaceDetail key={place.id} p={place} />
          ) : (
            <Empty>
              Không tìm thấy địa điểm. <Link to={root}>Về danh sách</Link>
            </Empty>
          )}
        </main>
        {target && modal && <ActionDialog p={target} action={modal.action} close={() => setModal(undefined)} />}
        {toast && (
          <div role="status" className="pl-toast">
            <Icon name="circleCheck" />
            {toast}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
