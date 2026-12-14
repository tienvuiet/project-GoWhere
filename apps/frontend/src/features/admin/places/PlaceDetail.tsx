import { Link, useSearchParams } from 'react-router'
import { useState } from 'react'
import { AdminIcon as Icon } from '../AdminIcon'
import { address, authors, cover, date, dayText, number, price, root, timestamp, weekdays } from './model'
import type { Place } from './model'
import { Dialog, Empty, Fields, More, Operation, Rating, Status, usePlaces } from './shared'
import { EditorTab } from './Editors'
import { LocationMap } from './LocationMap'
import { Reports } from './Reports'

const tabs = {
  overview: 'Tổng quan',
  photos: 'Hình ảnh',
  hours: 'Giờ hoạt động',
  reviews: 'Đánh giá',
  reports: 'Báo cáo',
  history: 'Lịch sử thay đổi',
}
function Reviews({ p }: { p: Place }) {
  const { save } = usePlaces()
  const [index, setIndex] = useState<number>()
  const [reason, setReason] = useState('')
  if (!p.reviews) return <Empty>Địa điểm này chưa có đánh giá.</Empty>
  const reviews = [
    'Không gian thoải mái, nhân viên nhiệt tình. Mình sẽ quay lại cùng bạn bè.',
    'Cuối tuần khá đông, nên đến sớm để có chỗ đẹp.',
    'Dễ tìm, nhưng chỗ gửi xe hơi xa. Mong địa điểm bổ sung hướng dẫn.',
  ]
  const hidden = index !== undefined && p.hiddenReviews.includes(index)
  const five = Math.round(p.reviews * (p.stars - 4))
  return (
    <section className="pl-panel pl-box pl-stack">
      <div className="pl-row">
        <h2>Đánh giá công khai</h2>
        <Rating p={p} />
      </div>
      <div className="pl-distribution">
        {[5, 4, 3, 2, 1].map((n, i) => {
          const count = i === 0 ? five : i === 1 ? p.reviews - five : 0
          return (
            <div key={n} className="pl-row">
              {n} sao
              <progress max={p.reviews} value={count} />
              {number(count)}
            </div>
          )
        })}
      </div>
      <h3>Đánh giá gần đây</h3>
      {reviews.map((text, i) => (
        <article key={i} className="pl-review">
          <div className="pl-between">
            <strong>
              {authors[i]} · {i ? 4 : 5} sao
            </strong>
            <small>
              {date(p.updated - (i + 1) * 86400000)} · {i === 1 ? 1 : 0} báo cáo ·{' '}
              {p.hiddenReviews.includes(i) ? 'Đã ẩn' : 'Đang hiển thị'}
            </small>
          </div>
          <p>{text}</p>
          <button
            className="pl-link"
            onClick={() => {
              setIndex(i)
              setReason('')
            }}
          >
            Xem đánh giá
          </button>
        </article>
      ))}
      {index !== undefined && (
        <Dialog title={'Đánh giá của ' + authors[index]} close={() => setIndex(undefined)}>
          <p>{reviews[index]}</p>
          <Link className="pl-link" to="/moderator">
            Chuyển đến kiểm duyệt nội dung
            <Icon name="arrow" />
          </Link>
          <label className="pl-field">
            Lý do thay đổi *<textarea value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <button
            className="pl-btn primary"
            disabled={!reason.trim()}
            onClick={() => {
              save(
                {
                  ...p,
                  hiddenReviews: hidden ? p.hiddenReviews.filter((i) => i !== index) : [...p.hiddenReviews, index],
                },
                (hidden ? 'Khôi phục' : 'Ẩn') + ' đánh giá của ' + authors[index],
                hidden ? 'Đã ẩn → Đang hiển thị' : 'Đang hiển thị → Đã ẩn',
                reason
              )
              setIndex(undefined)
            }}
          >
            {hidden ? 'Khôi phục đánh giá' : 'Ẩn đánh giá vi phạm'}
          </button>
        </Dialog>
      )}
    </section>
  )
}

export function PlaceDetail({ p }: { p: Place }) {
  const { categories, sources, reports, request } = usePlaces()
  const [params] = useSearchParams()
  const tab = params.get('tab') || 'overview'
  const category = categories.find((c) => c.id === p.category)?.name
  const summary: [string, string][] = []
  p.hours.forEach((d, i) => {
    const prev = summary.at(-1)
    if (prev && prev[1] === dayText(d)) prev[0] = prev[0].split(' – ')[0] + ' – ' + weekdays[i]
    else summary.push([weekdays[i]!, dayText(d)])
  })
  return (
    <>
      <Link className="pl-link" to={root}>
        <Icon name="previous" />
        Danh sách địa điểm
      </Link>
      <header className="pl-panel pl-detail">
        <div className="pl-intro">
          {cover(p) && <img src={cover(p)} alt={'Ảnh bìa ' + p.name} />}
          <div className="pl-stack">
            <div className="pl-row">
              <h1>{p.name}</h1>
              <Status value={p.status} />
            </div>
            <div className="pl-row">
              {category}
              <Rating p={p} />
              <Operation value={p.operation} />
            </div>
            <p>{address(p)}</p>
          </div>
          <div className="pl-row">
            <Link to={root + '/' + p.id + '/edit'} className="pl-btn primary">
              <Icon name="pencil" />
              Chỉnh sửa thông tin
            </Link>
            <button className="pl-btn" onClick={() => request(p, 'preview')}>
              <Icon name="external" />
              Xem trang công khai
            </button>
            <More p={p} detail />
          </div>
        </div>
        <nav className="pl-tabs" aria-label="Thông tin địa điểm">
          {Object.entries(tabs).map(([key, label]) => (
            <Link key={key} aria-current={key === tab ? 'page' : undefined} to={'?tab=' + key}>
              {label}
            </Link>
          ))}
        </nav>
      </header>
      {tab === 'photos' || tab === 'hours' ? (
        <EditorTab key={tab} p={p} photos={tab === 'photos'} />
      ) : tab === 'reports' ? (
        <Reports placeId={p.id} />
      ) : tab === 'reviews' ? (
        <Reviews p={p} />
      ) : tab === 'history' ? (
        <section className="pl-panel pl-box pl-stack">
          <h2>Lịch sử thay đổi</h2>
          <ol className="pl-timeline">
            {p.history.map((item, i) => (
              <li key={i}>
                <strong>{item.action}</strong>
                <small>
                  {item.by} · {timestamp(item.time)}
                </small>
                {item.change && <p>{item.change}</p>}
                {item.reason && <p>Lý do · {item.reason}</p>}
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <div className="pl-pair pl-overview">
          <section className="pl-panel pl-box pl-stack">
            <h2>Thông tin địa điểm</h2>
            <Fields
              items={[
                ['Tên địa điểm', p.name],
                ['Danh mục', category],
                ['Mô tả', p.description],
                ['Địa chỉ', address(p)],
                ['Điện thoại công khai', p.phone],
                [
                  'Trang web',
                  p.website && (
                    <a className="pl-link" href={p.website} target="_blank" rel="noreferrer">
                      {p.website}
                      <Icon name="external" />
                    </a>
                  ),
                ],
                ['Khoảng giá', price(p)],
                ['Nguồn dữ liệu', sources.find((s) => s.id === p.source)?.name],
                ['Nguồn tham chiếu', p.reference],
                ['Xác minh lần cuối', p.verified && p.verified.split('-').reverse().join('/')],
                ['Cập nhật gần nhất', timestamp(p.updated)],
              ]}
            />
          </section>
          <div className="pl-stack">
            <section className="pl-panel pl-box pl-stack">
              <h2>Vị trí trên bản đồ</h2>
              <LocationMap lat={p.lat} lng={p.lng} />
              <div className="pl-between">
                <small>Vĩ độ · {p.lat}</small>
                <small>Kinh độ · {p.lng}</small>
              </div>
            </section>
            <section className="pl-panel pl-box pl-stack">
              <div className="pl-between">
                <h2>Giờ hoạt động</h2>
                <Link to="?tab=hours" className="pl-link">
                  Chỉnh sửa
                </Link>
              </div>
              {summary.map(([days, text]) => (
                <div key={days} className="pl-between">
                  {days}
                  <strong>{text}</strong>
                </div>
              ))}
              {p.specialHours && <p>Giờ đặc biệt · {p.specialHours}</p>}
            </section>
            <section className="pl-panel pl-box pl-stack">
              <h2>Thống kê địa điểm</h2>
              <div className="pl-between">
                {['Lượt xem', 'Yêu thích', 'Đánh giá', 'Báo cáo'].map((label, i) => (
                  <div className="pl-stack" key={label}>
                    <small>{label}</small>
                    <strong>
                      {number([p.views, p.likes, p.reviews, reports.filter((r) => r.place === p.id).length][i]!)}
                    </strong>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  )
}
