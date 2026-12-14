import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker } from 'react-router'
import { AdminIcon as Icon } from '../AdminIcon'
import { date, dayText, swap, weekdays } from './model'
import type { Photo, Place, Schedule } from './model'
import { Dialog, Empty, usePlaces } from './shared'

export function useUnsaved(dirty: boolean) {
  const saved = useRef(false)
  const blocker = useBlocker(() => dirty && !saved.current)
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (dirty && !saved.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return {
    saved,
    warning: blocker.state === 'blocked' && (
      <Dialog title="Bỏ thay đổi chưa lưu?" close={blocker.reset}>
        <p>Các thay đổi của bạn sẽ mất nếu rời khỏi trang này.</p>
        <div className="pl-actions">
          <button type="button" className="pl-btn" onClick={blocker.reset}>
            Tiếp tục chỉnh sửa
          </button>
          <button type="button" className="pl-btn danger" onClick={blocker.proceed}>
            Bỏ thay đổi
          </button>
        </div>
      </Dialog>
    ),
  }
}

export function hoursError(d: Schedule) {
  if (d.mode !== 'open') return ''
  return d.slots.some(([start, end], i) => !start || !end || start >= end || (i > 0 && start < d.slots[i - 1]![1]))
    ? 'Nhập giờ theo thứ tự, không trùng nhau.'
    : ''
}
export function Hours({
  hours,
  onChange,
  special,
  onSpecial,
}: {
  hours: Schedule[]
  onChange: (v: Schedule[]) => void
  special: string
  onSpecial: (v: string) => void
}) {
  return (
    <div className="pl-hours">
      <button type="button" className="pl-link" onClick={() => onChange(hours.map(() => hours[0]!))}>
        <Icon name="calendar" />
        Áp dụng giờ thứ hai cho cả tuần
      </button>
      {hours.map((d, i) => {
        const update = (v: Partial<Schedule>) => onChange(hours.map((item, j) => (i === j ? { ...item, ...v } : item)))
        const last = d.slots.at(-1)![1]
        return (
          <div key={i} className="pl-day">
            <label className="pl-row">
              <input
                type="checkbox"
                role="switch"
                checked={d.mode !== 'closed'}
                onChange={(e) => update({ mode: e.target.checked ? 'open' : 'closed' })}
              />
              {weekdays[i]}
            </label>
            {d.mode === 'closed' ? (
              <span>Đóng cửa</span>
            ) : (
              <>
                <label className="pl-row">
                  <input
                    type="checkbox"
                    checked={d.mode === 'all'}
                    onChange={(e) => update({ mode: e.target.checked ? 'all' : 'open' })}
                  />
                  Mở 24 giờ
                </label>
                {d.mode === 'open' && (
                  <div>
                    {d.slots.map((slot, j) => (
                      <div className="pl-row" key={j}>
                        {slot.map((t, k) => (
                          <input
                            key={k}
                            aria-label={(k ? 'Giờ đóng cửa ' : 'Giờ mở cửa ') + weekdays[i] + ' ca ' + (j + 1)}
                            type="time"
                            value={t}
                            onChange={(e) =>
                              update({
                                slots: d.slots.map((pair, index) =>
                                  index !== j ? pair : k ? [pair[0], e.target.value] : [e.target.value, pair[1]]
                                ),
                              })
                            }
                          />
                        ))}
                        {d.slots.length > 1 && (
                          <button
                            type="button"
                            className="pl-icon"
                            aria-label="Xóa khung giờ"
                            onClick={() => update({ slots: d.slots.filter((_, index) => index !== j) })}
                          >
                            <Icon name="close" />
                          </button>
                        )}
                      </div>
                    ))}
                    {hoursError(d) && (
                      <span className="pl-error" role="alert">
                        {hoursError(d)}
                      </span>
                    )}
                  </div>
                )}
                {d.mode === 'open' && (
                  <button
                    type="button"
                    className="pl-link"
                    onClick={() => update({ slots: [...d.slots, [last, '23:59']] })}
                  >
                    <Icon name="plus" />
                    Thêm khung giờ
                  </button>
                )}
              </>
            )}
          </div>
        )
      })}
      <details className="pl-special" open={special ? true : undefined}>
        <summary>Ngày lễ và giờ hoạt động đặc biệt</summary>
        <label className="pl-field">
          Lịch ngoại lệ
          <textarea
            value={special}
            placeholder="Ví dụ, nghỉ ngày 1/1 và mở cửa từ 10 giờ ngày 2/1."
            onChange={(e) => onSpecial(e.target.value)}
          />
        </label>
      </details>
    </div>
  )
}

function readPhoto(file: File): Promise<Photo> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({ url: String(reader.result), credit: 'GoWhere', uploaded: Date.now() })
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
export function Photos({ photos, onChange }: { photos: Photo[]; onChange: (items: Photo[]) => void }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [remove, setRemove] = useState<number>()
  const [view, setView] = useState<Photo>()
  const input = useRef<HTMLInputElement>(null)
  const official = photos.filter((p) => !p.community)
  const community = photos.filter((p) => p.community)
  function update(list: Photo[]) {
    onChange([...list, ...community])
  }
  async function upload(files: FileList | null) {
    if (!files?.length || loading) return
    const items = Array.from(files)
    if (items.some((f) => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 5 * 1024 * 1024)) {
      setError('Chọn ảnh JPG, PNG hoặc WebP, tối đa 5 MB mỗi ảnh.')
      return
    }
    setLoading(true)
    setError('')
    try {
      update([...official, ...(await Promise.all(items.map(readPhoto)))])
    } catch {
      setError('Không thể đọc tệp ảnh. Vui lòng chọn lại.')
    } finally {
      setLoading(false)
    }
  }
  function card(photo: Photo, i: number) {
    return (
      <div className="pl-photo" key={i}>
        <button type="button" onClick={() => setView(photo)}>
          <img src={photo.url} alt={'Xem ảnh ' + (i + 1)} />
        </button>
        <div className="pl-between">
          <strong>{photo.community ? photo.credit : i === 0 ? 'Ảnh bìa' : 'Ảnh ' + (i + 1)}</strong>
          <small>{date(photo.uploaded)}</small>
        </div>
        {!photo.community && (
          <>
            <label className="pl-field">
              Nguồn và ghi công
              <input
                value={photo.credit}
                onChange={(e) =>
                  update(official.map((item, j) => (j === i ? { ...item, credit: e.target.value } : item)))
                }
              />
            </label>
            <div className="pl-row">
              <button
                type="button"
                className="pl-icon"
                aria-label="Di chuyển về trước"
                disabled={!i}
                onClick={() => update(swap(official, i, i - 1))}
              >
                <Icon name="previous" />
              </button>
              <button
                type="button"
                className="pl-icon"
                aria-label="Di chuyển về sau"
                disabled={i === official.length - 1}
                onClick={() => update(swap(official, i, i + 1))}
              >
                <Icon name="next" />
              </button>
              {i > 0 && (
                <button type="button" className="pl-link" onClick={() => update(swap(official, i, 0))}>
                  Đặt làm bìa
                </button>
              )}
              <button type="button" className="pl-icon" aria-label="Gỡ ảnh" onClick={() => setRemove(i)}>
                <Icon name="close" />
              </button>
            </div>
          </>
        )}
      </div>
    )
  }
  return (
    <div className="pl-stack">
      <h3>Ảnh chính thức</h3>
      <input
        ref={input}
        hidden
        multiple
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          void upload(e.target.files)
          e.target.value = ''
        }}
      />
      <button
        type="button"
        className="pl-drop"
        disabled={loading}
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          void upload(e.dataTransfer.files)
        }}
      >
        <Icon name="upload" />
        {loading ? 'Đang tải ảnh…' : 'Kéo thả ảnh vào đây hoặc chọn ảnh từ máy'}
        <small>JPG, PNG, WebP · Tối đa 5 MB mỗi ảnh</small>
      </button>
      {error && (
        <span role="alert" className="pl-error">
          {error}
        </span>
      )}
      <div className="pl-gallery">{official.map(card)}</div>
      <h3>Ảnh cộng đồng</h3>
      {community.length ? (
        <>
          <p>
            Ảnh do người dùng đóng góp.{' '}
            <Link to="/moderator" className="pl-link">
              Chuyển đến kiểm duyệt nội dung
            </Link>
          </p>
          <div className="pl-gallery">{community.map(card)}</div>
        </>
      ) : (
        <small>Chưa có ảnh cộng đồng.</small>
      )}
      {remove !== undefined && (
        <Dialog title="Gỡ ảnh chính thức?" close={() => setRemove(undefined)}>
          <p>Ảnh sẽ được gỡ khi bạn lưu thay đổi.</p>
          <div className="pl-actions">
            <button type="button" className="pl-btn" onClick={() => setRemove(undefined)}>
              Hủy
            </button>
            <button
              type="button"
              className="pl-btn danger"
              onClick={() => {
                update(official.filter((_, i) => i !== remove))
                setRemove(undefined)
              }}
            >
              Gỡ ảnh
            </button>
          </div>
        </Dialog>
      )}
      {view && (
        <Dialog title={view.credit || 'Xem ảnh'} close={() => setView(undefined)}>
          <img className="pl-preview" src={view.url} alt={view.credit} />
        </Dialog>
      )}
    </div>
  )
}

export function EditorTab({ p, photos }: { p: Place; photos: boolean }) {
  const { save } = usePlaces()
  const [draft, setDraft] = useState(p)
  const [dirty, setDirty] = useState(false)
  const { warning } = useUnsaved(dirty)
  const update = (v: Partial<Place>) => {
    setDraft({ ...draft, ...v })
    setDirty(true)
  }
  const invalid = photos ? draft.photos.some((item) => !item.credit.trim()) : draft.hours.some(hoursError)
  return (
    <section className="pl-panel pl-box pl-stack">
      <h2>{photos ? 'Quản lý hình ảnh' : 'Giờ hoạt động'}</h2>
      {photos ? (
        <Photos photos={draft.photos} onChange={(items) => update({ photos: items })} />
      ) : (
        <Hours
          hours={draft.hours}
          special={draft.specialHours}
          onSpecial={(specialHours) => update({ specialHours })}
          onChange={(hours) => update({ hours })}
        />
      )}
      {invalid && <Empty>{photos ? 'Cần ghi nguồn cho từng ảnh.' : 'Kiểm tra lại giờ mở cửa.'}</Empty>}
      <div className="pl-actions">
        <button
          className="pl-btn"
          disabled={!dirty}
          onClick={() => {
            setDraft(p)
            setDirty(false)
          }}
        >
          Hủy
        </button>
        <button
          className="pl-btn primary"
          disabled={!dirty || invalid}
          onClick={() => {
            const summary = (v: Place) =>
              photos
                ? v.photos.map((item) => item.credit).join(', ')
                : [...v.hours.map((item, i) => weekdays[i] + ' ' + dayText(item)), v.specialHours]
                    .filter(Boolean)
                    .join(', ')
            save(
              {
                ...p,
                ...(photos ? { photos: draft.photos } : { hours: draft.hours, specialHours: draft.specialHours }),
              },
              photos ? 'Cập nhật hình ảnh' : 'Cập nhật giờ hoạt động',
              summary(p) + ' → ' + summary(draft)
            )
            setDirty(false)
          }}
        >
          Lưu thay đổi
        </button>
      </div>
      {warning}
    </section>
  )
}
