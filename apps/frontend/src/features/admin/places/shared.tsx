import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AdminIcon as Icon } from '../AdminIcon'
import type { AdminIconName } from '../AdminIcon'
import { address, business, cover, number, publication, root, dayText, weekdays, price } from './model'
import type { Category, Place, Report, Source } from './model'

export const actions = {
  hide: 'Ẩn địa điểm',
  restore: 'Khôi phục địa điểm',
  archive: 'Lưu trữ địa điểm',
  operation: 'Cập nhật trạng thái kinh doanh',
  preview: 'Xem trang công khai',
}
export type Action = keyof typeof actions
export type Workspace = {
  places: Place[]
  categories: Category[]
  sources: Source[]
  reports: Report[]
  setCategories: (items: Category[]) => void
  setSources: (items: Source[]) => void
  setReports: (items: Report[]) => void
  save: (place: Place, action: string, change?: string, reason?: string) => void
  request: (p: Place, action: Action) => void
  notify: (message: string) => void
}
export const Context = createContext<Workspace | null>(null)
export function usePlaces() {
  return useContext(Context)!
}

export function Dialog({
  title,
  close,
  children,
  drawer = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={'pl-dialog' + (drawer ? ' pl-drawer' : '')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="pl-between">
        <h2>{title}</h2>
        <button type="button" className="pl-icon" aria-label="Đóng" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="pl-empty" role="status">
      <Icon name="noPin" />
      {children}
    </div>
  )
}
export function Rating({ p }: { p: Place }) {
  return p.reviews ? (
    <span className="pl-rating">
      <Icon name="star" />
      {p.stars.toFixed(1).replace('.', ',')} <small>({number(p.reviews)})</small>
    </span>
  ) : (
    <>Chưa có</>
  )
}
export function Identity({ p }: { p: Place }) {
  return (
    <Link to={root + '/' + p.id} className="pl-id">
      {cover(p) ? (
        <img src={cover(p)} alt="" />
      ) : (
        <span className="pl-noimage">
          <Icon name="photo" />
        </span>
      )}
      <span>
        <strong>{p.name}</strong>
        <small>{[p.ward, p.city].filter(Boolean).join(', ') || 'Chưa có địa chỉ'}</small>
      </span>
    </Link>
  )
}
export function Status({ value }: { value: Place['status'] }) {
  return (
    <span className={'pl-tag ' + value}>
      <Icon
        name={value === 'ACTIVE' ? 'eye' : value === 'DRAFT' ? 'pencil' : value === 'HIDDEN' ? 'hidden' : 'archive'}
      />
      {publication[value]}
    </span>
  )
}
export function Operation({ value }: { value: Place['operation'] }) {
  return <span className={'pl-operation ' + value}>{business[value]}</span>
}
export function More({ p, detail = false }: { p: Place; detail?: boolean }) {
  const { request } = usePlaces()
  const [position, setPosition] = useState<{ top: number; right: number }>()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!position) return
    const dismiss = () => setPosition(undefined)
    const outside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) dismiss()
    }
    window.addEventListener('click', outside)
    window.addEventListener('resize', dismiss)
    window.addEventListener('scroll', dismiss, true)
    return () => {
      window.removeEventListener('click', outside)
      window.removeEventListener('resize', dismiss)
      window.removeEventListener('scroll', dismiss, true)
    }
  }, [position])
  function button(action: Action, icon: AdminIconName) {
    return (
      <button
        type="button"
        onClick={() => {
          setPosition(undefined)
          request(p, action)
        }}
      >
        <Icon name={icon} />
        {actions[action]}
      </button>
    )
  }
  return (
    <div
      ref={ref}
      className="pl-more"
      onClick={(e) => e.stopPropagation()}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPosition(undefined)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setPosition(undefined)
          ref.current?.querySelector('button')?.focus()
        }
      }}
    >
      <button
        className={detail ? 'pl-btn' : 'pl-icon'}
        type="button"
        aria-label={'Thao tác với ' + p.name}
        aria-expanded={!!position}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          setPosition(
            position
              ? undefined
              : {
                  top: Math.max(8, Math.min(box.bottom + 4, innerHeight - 252)),
                  right: Math.max(8, Math.min(innerWidth - box.right, innerWidth - 288)),
                }
          )
        }}
      >
        <Icon name="more" />
      </button>
      {position && (
        <div className="admin-popover" style={position}>
          {!detail && (
            <>
              <Link to={root + '/' + p.id}>
                <Icon name="info" />
                Xem chi tiết
              </Link>
              <Link to={root + '/' + p.id + '/edit'}>
                <Icon name="pencil" />
                Chỉnh sửa
              </Link>
              {button('preview', 'external')}
            </>
          )}
          {p.status === 'ACTIVE' ? button('hide', 'hidden') : p.status !== 'DRAFT' && button('restore', 'refresh')}
          {detail && button('operation', 'clock')}
          {p.status !== 'ARCHIVED' && button('archive', 'archive')}
        </div>
      )}
    </div>
  )
}
export function ActionDialog({ p, action, close }: { p: Place; action: Action; close: () => void }) {
  const { save, categories } = usePlaces()
  const [reason, setReason] = useState('')
  const [operation, setOperation] = useState(p.operation)
  if (action === 'preview')
    return (
      <Dialog title="Xem trước trang công khai" close={close}>
        {p.status !== 'ACTIVE' && <p>Địa điểm này hiện không hiển thị với người dùng.</p>}
        {cover(p) && <img className="pl-preview" alt={p.name} src={cover(p)} />}
        <h2>{p.name}</h2>
        <div className="pl-row">
          {categories.find((c) => c.id === p.category)?.name}
          <Rating p={p} />
          <Operation value={p.operation} />
        </div>
        <p>{address(p)}</p>
        <p>{p.description}</p>
        <p>{p.phone}</p>
        <p>{price(p)}</p>
        <h3>Giờ hoạt động</h3>
        {p.hours.map((d, i) => (
          <div className="pl-between" key={i}>
            {weekdays[i]}
            <strong>{dayText(d)}</strong>
          </div>
        ))}
        {p.specialHours && <p>{p.specialHours}</p>}
      </Dialog>
    )
  const status =
    action === 'hide' ? 'HIDDEN' : action === 'restore' ? 'ACTIVE' : action === 'archive' ? 'ARCHIVED' : p.status
  const change =
    action === 'operation'
      ? business[p.operation] + ' → ' + business[operation]
      : publication[p.status] + ' → ' + publication[status]
  return (
    <Dialog title={actions[action]} close={close}>
      <Identity p={p} />
      {action === 'operation' ? (
        <label className="pl-field">
          Trạng thái kinh doanh
          <select value={operation} onChange={(e) => setOperation(e.target.value as Place['operation'])}>
            {options(business)}
          </select>
        </label>
      ) : (
        <p>
          {change}.{' '}
          {action === 'restore'
            ? 'Người dùng sẽ thấy địa điểm trên GoWhere.'
            : 'Địa điểm sẽ ngừng hiển thị công khai. Các đánh giá, lượt yêu thích, bình chọn và lịch trình được giữ lại.'}
        </p>
      )}
      <label className="pl-field">
        Lý do thay đổi *
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Nhập lý do để lưu vào lịch sử…"
        />
      </label>
      <div className="pl-actions">
        <button className="pl-btn" onClick={close}>
          Hủy
        </button>
        <button
          className={'pl-btn ' + (action === 'archive' || action === 'hide' ? 'danger' : 'primary')}
          disabled={!reason.trim() || (action === 'operation' && operation === p.operation)}
          onClick={() => {
            save({ ...p, status, operation }, actions[action], change, reason.trim())
            close()
          }}
        >
          Xác nhận
        </button>
      </div>
    </Dialog>
  )
}
export function options(items: Record<string, string>) {
  return Object.entries(items).map(([key, label]) => (
    <option value={key} key={key}>
      {label}
    </option>
  ))
}
export function Fields({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="pl-fields">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || 'Chưa cập nhật'}</dd>
        </div>
      ))}
    </dl>
  )
}
