import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { AdminIcon as Icon } from '../AdminIcon'
import { searchable } from '../AdminShared'
import { number, root, timestamp } from './model'
import type { Category, Source } from './model'
import { Dialog, Fields, Status, usePlaces } from './shared'

export function Categories() {
  const { categories, setCategories, places, notify } = usePlaces()
  const [open, setOpen] = useState([10])
  const [edit, setEdit] = useState<Category>()
  const parents = categories.filter((c) => !c.parent)
  function create(parent = 0) {
    setEdit({ id: 0, name: '', parent, hidden: false, icon: parents.find((c) => c.id === parent)?.icon ?? 'layers' })
  }
  function toggle(id: number) {
    setOpen(open.includes(id) ? open.filter((v) => v !== id) : [...open, id])
  }
  function update(item: Category) {
    if (item.id) setCategories(categories.map((c) => (c.id === item.id ? item : c)))
    else setCategories([...categories, { ...item, id: Math.max(...categories.map((c) => c.id)) + 1 }])
    if (item.parent && !open.includes(item.parent)) toggle(item.parent)
    setEdit(undefined)
    notify('Đã cập nhật danh mục ' + item.name)
  }
  function rows(parent = 0): React.ReactNode {
    const siblings = categories.filter((c) => c.parent === parent)
    return siblings.map((c, i) => {
      const children = categories.filter((item) => item.parent === c.id)
      const count = places.filter((p) => p.category === c.id || children.some((item) => item.id === p.category)).length
      function move(offset: number) {
        const copy = [...categories]
        const a = categories.indexOf(c),
          b = categories.indexOf(siblings[i + offset]!)
        copy[a] = copy[b]!
        copy[b] = c
        setCategories(copy)
        notify('Đã cập nhật thứ tự hiển thị.')
      }
      const name = (
        <>
          <Icon name={c.icon} />
          {c.name}
        </>
      )
      return (
        <Fragment key={c.id}>
          <tbody>
            <tr className={parent ? 'child' : 'parent'}>
              <th scope="row">
                {parent ? (
                  <span className="pl-row">{name}</span>
                ) : (
                  <button className="pl-link" aria-expanded={open.includes(c.id)} onClick={() => toggle(c.id)}>
                    <Icon name={open.includes(c.id) ? 'chevron' : 'next'} />
                    {name}
                  </button>
                )}
              </th>
              <td data-label="Danh mục cha">{parents.find((item) => item.id === parent)?.name ?? '—'}</td>
              <td data-label="Địa điểm">
                <Link className="pl-link" to={root + '?category=' + c.id}>
                  {number(count)}
                </Link>
              </td>
              <td data-label="Trạng thái">
                <Status value={c.hidden ? 'HIDDEN' : 'ACTIVE'} />
              </td>
              <td data-label="Thứ tự">
                <div className="pl-order">
                  <button className="pl-icon" aria-label={'Đưa lên ' + c.name} disabled={!i} onClick={() => move(-1)}>
                    <Icon name="previous" />
                  </button>
                  {i + 1}
                  <button
                    className="pl-icon"
                    aria-label={'Đưa xuống ' + c.name}
                    disabled={i === siblings.length - 1}
                    onClick={() => move(1)}
                  >
                    <Icon name="next" />
                  </button>
                </div>
              </td>
              <td>
                <div className="pl-row">
                  {!parent && (
                    <button
                      className="pl-icon"
                      title="Thêm danh mục con"
                      aria-label={'Thêm danh mục con cho ' + c.name}
                      onClick={() => create(c.id)}
                    >
                      <Icon name="plus" />
                    </button>
                  )}
                  <button
                    className="pl-icon"
                    title="Chỉnh sửa"
                    aria-label={'Chỉnh sửa ' + c.name}
                    onClick={() => setEdit(c)}
                  >
                    <Icon name="pencil" />
                  </button>
                  <button
                    className="pl-icon"
                    title={c.hidden ? 'Khôi phục danh mục' : 'Ẩn danh mục'}
                    aria-label={(c.hidden ? 'Khôi phục ' : 'Ẩn ') + c.name}
                    onClick={() => update({ ...c, hidden: !c.hidden })}
                  >
                    <Icon name={c.hidden ? 'refresh' : 'hidden'} />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
          {!parent && open.includes(c.id) && rows(c.id)}
        </Fragment>
      )
    })
  }
  const duplicate =
    edit &&
    categories.some(
      (c) => c.parent === edit.parent && c.id !== edit.id && searchable(c.name) === searchable(edit.name.trim())
    )
  return (
    <>
      <header className="pl-heading">
        <div>
          <h1>Quản lý danh mục</h1>
          <p>Phân nhóm địa điểm và sắp xếp thứ tự hiển thị trên GoWhere.</p>
        </div>
        <button className="pl-btn primary" onClick={() => create()}>
          <Icon name="plus" />
          Thêm danh mục
        </button>
      </header>
      <section className="pl-panel pl-list">
        <table className="pl-table pl-categories">
          <thead>
            <tr>
              {['Tên danh mục', 'Danh mục cha', 'Địa điểm', 'Trạng thái', 'Thứ tự', 'Thao tác'].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          {rows()}
        </table>
      </section>
      {edit && (
        <Dialog
          title={edit.id ? 'Chỉnh sửa danh mục' : edit.parent ? 'Thêm danh mục con' : 'Thêm danh mục'}
          close={() => setEdit(undefined)}
        >
          <label className="pl-field">
            Tên danh mục *<input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          </label>
          {duplicate && <span className="pl-error">Danh mục này đã tồn tại.</span>}
          <label className="pl-field">
            Danh mục cha
            <select
              disabled={!!edit.id && !edit.parent}
              value={edit.parent}
              onChange={(e) => setEdit({ ...edit, parent: +e.target.value })}
            >
              {!edit.id || !edit.parent ? <option value={0}>Không có</option> : null}
              {parents.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="pl-actions">
            <button className="pl-btn" onClick={() => setEdit(undefined)}>
              Hủy
            </button>
            <button
              className="pl-btn primary"
              disabled={duplicate || !edit.name.trim()}
              onClick={() => update({ ...edit, name: edit.name.trim() })}
            >
              Lưu thay đổi
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}

export function Sources() {
  const { sources, setSources, places, notify } = usePlaces()
  const [selected, setSelected] = useState<Source>()
  const [editing, setEditing] = useState(false)
  const count = (id: number) => number(places.filter((p) => p.source === id).length)
  function commit(item: Source) {
    setSources(sources.map((s) => (s.id === item.id ? { ...item, updated: Date.now() } : s)))
    setSelected(undefined)
    notify('Đã cập nhật nguồn dữ liệu.')
  }
  return (
    <>
      <header className="pl-heading">
        <div>
          <h1>Nguồn dữ liệu</h1>
          <p>Kiểm tra nguồn gốc, quyền sử dụng và tình trạng xác minh dữ liệu địa điểm.</p>
        </div>
      </header>
      <div className="pl-pair">
        {sources.map((s) => (
          <section key={s.id} className="pl-panel pl-box pl-stack">
            <div className="pl-between">
              <h2>{s.name}</h2>
              <span className={'pl-tag ' + (s.verified ? 'ACTIVE' : 'DRAFT')}>
                {s.verified ? 'Đã xác minh' : 'Cần xác minh'}
              </span>
            </div>
            <Fields
              items={[
                ['Loại nguồn', s.type],
                ['Địa điểm', count(s.id)],
                ['Cập nhật lần cuối', timestamp(s.updated)],
                ['Tham chiếu', s.reference],
                ['Quyền sử dụng', s.rights],
              ]}
            />
            <div className="pl-between">
              <Link className="pl-link" to={root + '?source=' + s.id}>
                Xem địa điểm
                <Icon name="arrow" />
              </Link>
              <button
                className="pl-btn"
                onClick={() => {
                  setEditing(false)
                  setSelected(s)
                }}
              >
                Xem chi tiết
              </button>
            </div>
          </section>
        ))}
      </div>
      {selected && (
        <Dialog title={editing ? 'Cập nhật nguồn dữ liệu' : selected.name} close={() => setSelected(undefined)}>
          {editing ? (
            <>
              {(['name', 'reference', 'rights'] as const).map((key, i) => (
                <label className="pl-field" key={key}>
                  {['Tên nguồn', 'Nguồn tham chiếu', 'Quyền sử dụng và ghi công'][i]}
                  <input value={selected[key]} onChange={(e) => setSelected({ ...selected, [key]: e.target.value })} />
                </label>
              ))}
              <label className="pl-row">
                <input
                  type="checkbox"
                  checked={selected.verified}
                  onChange={(e) => setSelected({ ...selected, verified: e.target.checked })}
                />
                Đã xác minh
              </label>
              <button className="pl-btn primary" disabled={!selected.name.trim()} onClick={() => commit(selected)}>
                Lưu thay đổi
              </button>
            </>
          ) : (
            <>
              <Fields
                items={[
                  ['Loại nguồn', selected.type],
                  ['Địa điểm liên kết', count(selected.id)],
                  ['Tham chiếu', selected.reference],
                  ['Quyền sử dụng', selected.rights],
                ]}
              />
              <div className="pl-actions">
                {selected.verified && (
                  <button className="pl-btn" onClick={() => commit({ ...selected, verified: false })}>
                    Đánh dấu cần xác minh
                  </button>
                )}
                <button className="pl-btn primary" onClick={() => setEditing(true)}>
                  Cập nhật thông tin
                </button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  )
}
