import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AdminIcon as Icon } from '../AdminIcon'
import { address, blankPlace, business, dayText, price, publication, root } from './model'
import type { Place } from './model'
import { Dialog, options, usePlaces } from './shared'
import { Hours, Photos, hoursError, useUnsaved } from './Editors'
import { LocationMap } from './LocationMap'

const sections = [
  'Thông tin cơ bản',
  'Địa chỉ và vị trí',
  'Khoảng giá',
  'Hình ảnh',
  'Giờ hoạt động',
  'Nguồn dữ liệu',
  'Trạng thái',
]

function validate(p: Place, draft: boolean) {
  const errors: Record<string, string> = {}
  if (!p.name.trim()) errors.name = 'Nhập tên địa điểm.'
  if (!draft) {
    if (!p.category) errors.category = 'Chọn danh mục chính.'
    if (!p.city.trim()) errors.city = 'Nhập tỉnh hoặc thành phố.'
    if (!p.ward.trim()) errors.ward = 'Nhập phường hoặc xã.'
    if (!p.address.trim()) errors.address = 'Nhập địa chỉ chi tiết.'
  }
  if (p.phone && !/^\+?[\d .()-]{8,20}$/.test(p.phone)) errors.phone = 'Số điện thoại không hợp lệ.'
  if (p.website && (!/^https?:\/\//i.test(p.website) || !URL.canParse(p.website)))
    errors.website = 'Nhập đường dẫn bắt đầu bằng https:// hoặc http://.'
  if (!p.lat || !(Math.abs(+p.lat) <= 90)) errors.lat = 'Vĩ độ từ -90 đến 90.'
  if (!p.lng || !(Math.abs(+p.lng) <= 180)) errors.lng = 'Kinh độ từ -180 đến 180.'
  if (+p.min < 0) errors.min = 'Giá không được âm.'
  if (+p.max < 0 || (p.max && +p.min > +p.max)) errors.max = 'Giá cao nhất phải từ giá thấp nhất trở lên.'
  if (p.photos.some((photo) => !photo.credit.trim())) errors.photos = 'Cần ghi nguồn cho từng ảnh.'
  if (p.hours.some(hoursError)) errors.hours = 'Kiểm tra các khung giờ mở cửa.'
  if (p.verified > new Date().toLocaleDateString('sv-SE')) errors.verified = 'Ngày xác minh không được ở tương lai.'
  return errors
}

export function PlaceForm({ place }: { place?: Place }) {
  const { places, categories, sources, save } = usePlaces()
  const navigate = useNavigate()
  const [p, setPlace] = useState(() => place ?? blankPlace(Math.max(...places.map((item) => item.id)) + 1))
  const [dirty, setDirty] = useState(false)
  const { saved, warning } = useUnsaved(dirty)
  const [attempt, setAttempt] = useState<boolean>()
  const [confirm, setConfirm] = useState<Place>()
  const [reason, setReason] = useState('')
  const errors = attempt === undefined ? {} : validate(p, attempt)
  const parent = categories.find((c) => c.id === p.category)?.parent || p.category
  const back = place ? root + '/' + place.id : root
  const update = (v: Partial<Place>) => {
    setDirty(true)
    setPlace({ ...p, ...v })
  }
  function field(
    key:
      | 'name'
      | 'phone'
      | 'website'
      | 'city'
      | 'ward'
      | 'address'
      | 'lat'
      | 'lng'
      | 'min'
      | 'max'
      | 'reference'
      | 'verified',
    label: string,
    type = 'text'
  ) {
    return (
      <label className="pl-field">
        {label}
        <input
          type={type}
          name={key}
          aria-invalid={!!errors[key]}
          step={type === 'number' ? 'any' : undefined}
          value={p[key]}
          onChange={(e) => update({ [key]: e.target.value })}
        />
        {errors[key] && <span className="pl-error">{errors[key]}</span>}
      </label>
    )
  }
  function commit(next: Place) {
    const summary = (item: Place) => [
      item.name,
      address(item),
      price(item),
      publication[item.status],
      business[item.operation],
      item.phone,
      item.website,
      item.description,
      categories.find((c) => c.id === item.category)?.name,
      item.lat,
      item.lng,
      sources.find((s) => s.id === item.source)?.name,
      item.reference,
      item.verified,
      item.specialHours,
      item.photos.length + ' ảnh',
      ...item.hours.map(dayText),
    ]
    const before = place ? summary(place) : []
    const changes = summary(next).flatMap((value, i) =>
      value === before[i] ? [] : [(before[i] || 'Chưa có') + ' → ' + (value || 'Trống')]
    )
    save(
      next,
      !place ? 'Thêm địa điểm' : next.status === 'DRAFT' ? 'Lưu bản nháp' : 'Chỉnh sửa thông tin',
      place ? changes.join(' · ') : publication[next.status],
      reason
    )
    saved.current = true
    void navigate(root + '/' + next.id, { replace: true })
  }
  function submit(draft: boolean) {
    const next = { ...p, name: p.name.trim(), status: draft ? ('DRAFT' as const) : p.status }
    const dict = validate(next, draft)
    setAttempt(draft)
    if (Object.keys(dict).length) {
      requestAnimationFrame(() => document.getElementById('pl-errors')?.focus())
      return
    }
    if (place && (next.status !== place.status || next.operation !== place.operation)) setConfirm(next)
    else commit(next)
  }
  return (
    <>
      <header className="pl-heading">
        <h1>{place ? 'Chỉnh sửa địa điểm' : 'Thêm địa điểm'}</h1>
        <Link className="pl-link" to={back}>
          <Icon name="previous" />
          Quay lại
        </Link>
      </header>
      <form
        className="pl-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit(p.status === 'DRAFT')
        }}
      >
        <nav aria-label="Các phần của biểu mẫu" className="pl-panel">
          {sections.map((label, i) => (
            <a
              href={'#section-' + i}
              key={label}
              onClick={(e) => {
                e.preventDefault()
                document.getElementById('section-' + i)?.scrollIntoView()
              }}
            >
              {i + 1}. {label}
            </a>
          ))}
        </nav>
        <div className="pl-stack">
          {!!Object.keys(errors).length && (
            <div className="pl-error pl-panel pl-box" role="alert" tabIndex={-1} id="pl-errors">
              <strong>Vui lòng kiểm tra lại thông tin</strong>
              {Object.entries(errors).map(([key, message]) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => {
                    const node =
                      document.getElementsByName(key)[0] ??
                      document.getElementById(key === 'hours' ? 'section-4' : 'section-3')
                    node?.scrollIntoView({ block: 'center' })
                    node?.focus()
                  }}
                >
                  {message}
                </button>
              ))}
            </div>
          )}
          <section id="section-0" className="pl-panel pl-box pl-stack">
            <h2>{sections[0]}</h2>
            {field('name', 'Tên địa điểm *')}
            <div className="pl-pair">
              <label className="pl-field">
                Danh mục chính *
                <select name="category" value={parent} onChange={(e) => update({ category: +e.target.value })}>
                  <option value={0}>Chọn danh mục</option>
                  {categories
                    .filter((c) => !c.parent && (!c.hidden || c.id === parent))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
                {errors.category && <span className="pl-error">{errors.category}</span>}
              </label>
              <label className="pl-field">
                Danh mục con
                <select disabled={!parent} value={p.category} onChange={(e) => update({ category: +e.target.value })}>
                  <option value={parent}>Chọn danh mục con</option>
                  {categories
                    .filter((c) => parent && c.parent === parent && (!c.hidden || c.id === p.category))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <label className="pl-field">
              Mô tả địa điểm
              <textarea value={p.description} onChange={(e) => update({ description: e.target.value })} />
            </label>
            <div className="pl-pair">
              {field('phone', 'Số điện thoại công khai', 'tel')}
              {field('website', 'Trang web', 'url')}
            </div>
          </section>
          <section id="section-1" className="pl-panel pl-box pl-stack">
            <h2>{sections[1]}</h2>
            <div className="pl-pair">
              {field('city', 'Tỉnh / Thành phố *')}
              {field('ward', 'Phường / Xã *')}
            </div>
            {field('address', 'Địa chỉ chi tiết *')}
            <LocationMap lat={p.lat} lng={p.lng} move={(lat, lng) => update({ lat, lng })} />
            <small>Chọn một điểm trên bản đồ, kéo ghim hoặc nhập tọa độ để xác nhận vị trí.</small>
            <div className="pl-pair">
              {field('lat', 'Vĩ độ *', 'number')}
              {field('lng', 'Kinh độ *', 'number')}
            </div>
          </section>
          <section id="section-2" className="pl-panel pl-box pl-stack">
            <h2>{sections[2]}</h2>
            <div className="pl-pair">
              {field('min', 'Giá thấp nhất (VND)', 'number')}
              {field('max', 'Giá cao nhất (VND)', 'number')}
            </div>
          </section>
          <section id="section-3" tabIndex={-1} className="pl-panel pl-box pl-stack">
            <h2>{sections[3]}</h2>
            <Photos photos={p.photos} onChange={(photos) => update({ photos })} />
          </section>
          <section id="section-4" tabIndex={-1} className="pl-panel pl-box pl-stack">
            <h2>{sections[4]}</h2>
            <Hours
              hours={p.hours}
              special={p.specialHours}
              onSpecial={(specialHours) => update({ specialHours })}
              onChange={(hours) => update({ hours })}
            />
          </section>
          <section id="section-5" className="pl-panel pl-box pl-stack">
            <h2>{sections[5]}</h2>
            <div className="pl-pair">
              <label className="pl-field">
                Nguồn dữ liệu
                <select value={p.source} onChange={(e) => update({ source: +e.target.value })}>
                  {sources.map((s) => (
                    <option value={s.id} key={s.id}>
                      {s.type} · {s.name}
                    </option>
                  ))}
                </select>
              </label>
              {field('verified', 'Ngày xác minh gần nhất', 'date')}
            </div>
            {field('reference', 'Nguồn tham chiếu')}
          </section>
          <section id="section-6" className="pl-panel pl-box pl-stack">
            <h2>{sections[6]}</h2>
            <div className="pl-pair">
              <label className="pl-field">
                Trạng thái hiển thị
                <select value={p.status} onChange={(e) => update({ status: e.target.value as Place['status'] })}>
                  {options(place ? publication : { ACTIVE: publication.ACTIVE, DRAFT: publication.DRAFT })}
                </select>
              </label>
              <label className="pl-field">
                Trạng thái kinh doanh
                <select
                  value={p.operation}
                  onChange={(e) => update({ operation: e.target.value as Place['operation'] })}
                >
                  {options(business)}
                </select>
              </label>
            </div>
          </section>
        </div>
        <footer className="pl-panel pl-actions pl-sticky">
          <Link className="pl-btn" to={back}>
            Hủy
          </Link>
          <button type="button" className="pl-btn" onClick={() => submit(true)}>
            Lưu bản nháp
          </button>
          <button className="pl-btn primary" type="submit" disabled={!place && p.status === 'DRAFT'}>
            {place ? 'Lưu thay đổi' : 'Lưu và công bố'}
          </button>
        </footer>
      </form>
      {warning}
      {confirm && place && (
        <Dialog title="Xác nhận thay đổi trạng thái" close={() => setConfirm(undefined)}>
          {confirm.status !== place.status && (
            <p>
              {publication[place.status]} → {publication[confirm.status]}
            </p>
          )}
          {confirm.operation !== place.operation && (
            <p>
              {business[place.operation]} → {business[confirm.operation]}
            </p>
          )}
          <label className="pl-field">
            Lý do thay đổi *<textarea value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <div className="pl-actions">
            <button className="pl-btn" onClick={() => setConfirm(undefined)}>
              Hủy
            </button>
            <button className="pl-btn primary" disabled={!reason.trim()} onClick={() => commit(confirm)}>
              Xác nhận
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
