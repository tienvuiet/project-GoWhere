import { useState } from 'react'
import { Link } from 'react-router'
import { FavoriteButton } from '../../home/Favorites'
import { Flourish, HomeIcon } from '../../home/HomeGraphics'
import { HomeDialog } from '../../home/HomeHeader'
import { photoPath, places } from '../../home/homeData'
import type { Place } from '../../home/homeData'

const tabs = [
  ['overview', 'grid', 'Tổng quan'],
  ['reviews', 'review', 'Đánh giá'],
  ['favorites', 'heart', 'Yêu thích'],
  ['lists', 'bookmark', 'Danh sách đã lưu'],
  ['photos', 'photo', 'Ảnh trải nghiệm'],
] as const
export type ProfileTab = typeof tabs[number][0]

const [cafe, hotpot, bowling, lake] = places
const experiences = [
  { place: cafe, date: '08/12/2026', quote: 'Không gian rất chill, đồ uống ngon, hợp để làm việc và trò chuyện cùng bạn bè.' },
  { place: hotpot, date: '05/12/2026', quote: 'Lẩu đậm đà, đồ tươi và nhiều. Đi nhóm bạn rất hợp, giá cũng hợp lý.' },
  { place: lake, date: '01/12/2026', quote: 'Không gian thoáng mát, rất thích hợp để dạo bộ và chụp ảnh vào buổi chiều.' },
  { place: bowling, date: '20/11/2026', quote: 'Cả nhóm chơi rất vui, sân rộng và có nhiều chỗ ngồi nghỉ.' },
]

const collections = [
  { title: 'Quán cà phê cuối tuần', photos: [cafe, lake, cafe], description: 'Những quán cà phê có không gian đẹp, yên tĩnh tại Hà Nội.',
    names: [cafe.name, 'Cà phê Đinh', 'Ban Công', 'Tranquil Books & Coffee', 'Loading T', 'All Day Coffee'] },
  { title: 'Địa điểm muốn ghé', photos: [lake, hotpot, bowling], description: 'Danh sách những địa điểm đang muốn trải nghiệm thời gian tới.',
    names: [lake.name, hotpot.name, bowling.name, 'Hồ Tây', 'Phố cổ', 'Văn Miếu', 'Cầu Long Biên', 'Nhà hát Lớn'] },
  { title: 'Hẹn hò buổi tối', photos: [hotpot, cafe, lake], description: 'Ăn tối, uống cà phê và đi dạo quanh hồ.',
    names: [hotpot.name, cafe.name, lake.name] },
  { title: 'Đi cùng hội bạn', photos: [bowling, hotpot, cafe], description: 'Chỗ vui chơi và ăn uống cho cả nhóm.',
    names: [bowling.name, hotpot.name, cafe.name, 'Công viên Thống Nhất'] },
]

export function ProfileStats({ onSelect, favorites }: { onSelect: (tab: ProfileTab) => void; favorites: string[] }) {
  return <div className="profile-stats">
    {tabs.slice(1, 4).map(([tab, icon, label]) => <button key={tab} onClick={() => onSelect(tab)}>
      <strong><HomeIcon name={icon} />{tab === 'reviews' ? experiences.length
        : tab === 'lists' ? collections.length : places.filter((place) => favorites.includes(place.id)).length}</strong>
      {tab === 'favorites' ? 'Địa điểm yêu thích' : label}
    </button>)}
  </div>
}

type ActivityProps = {
  tab: ProfileTab
  onSelect: (tab: ProfileTab) => void
  favorites: string[]
  toggleFavorite: (id: string) => void
}

export function ProfileActivity({ tab, onSelect, favorites, toggleFavorite }: ActivityProps) {
  const [detail, setDetail] = useState<Place>()
  const [collection, setCollection] = useState<typeof collections[number]>()
  const overview = tab === 'overview'
  const visible = overview ? experiences.slice(0, 3) : tab === 'favorites'
    ? experiences.filter(({ place }) => favorites.includes(place.id)) : experiences

  return <div className="profile-activity">
    <div className="profile-tabs" role="group" aria-label="Nội dung hồ sơ">
      {tabs.map(([id, icon, label]) => <button key={id} aria-pressed={tab === id} onClick={() => onSelect(id)}>
        <HomeIcon name={icon} />{label}
      </button>)}
    </div>

    {tab !== 'lists' && <section>
      <div className="profile-heading">
        <h2>{overview ? 'Trải nghiệm gần đây' : tabs.find(([id]) => id === tab)?.[2]}<Flourish /></h2>
        {overview && <button className="home-text-button" onClick={() => onSelect('reviews')}>Xem tất cả đánh giá <HomeIcon name="arrow" /></button>}
      </div>
      {!visible.length && <div className="home-empty">
        <p>Bạn chưa yêu thích địa điểm nào.</p>
        <Link className="home-text-button" to="/#kham-pha">Khám phá địa điểm <HomeIcon name="arrow" /></Link>
      </div>}
      <div className="profile-cards">
        {visible.map(({ place, date, quote }) => <article key={place.id} className="home-card profile-card">
          <div className="home-card-media">
            <button className="home-photo-button" onClick={() => setDetail(place)} aria-label={`Xem ảnh ${place.name}`}>
              <img src={photoPath(place.image)} alt={place.name} />
            </button>
            <FavoriteButton label={place.name} saved={favorites.includes(place.id)} onClick={() => toggleFavorite(place.id)} />
          </div>
          {tab !== 'photos' && <div className="profile-card-body">
            <h3>{place.name}</h3>
            <div><strong className="home-rating"><HomeIcon name="star" />{place.rating}</strong> · {place.category}</div>
            <blockquote>“{quote}”</blockquote>
            <div className="profile-card-bottom">
              <span><HomeIcon name="calendar" />{date}</span>
              <button onClick={() => setDetail(place)}>Xem chi tiết <HomeIcon name="arrow" /></button>
            </div>
          </div>}
        </article>)}
      </div>
    </section>}

    {(overview || tab === 'lists') && <section>
      <div className="profile-heading">
        <h2>Danh sách đã lưu<Flourish /></h2>
        {overview && <button className="home-text-button" onClick={() => onSelect('lists')}>Xem tất cả danh sách <HomeIcon name="arrow" /></button>}
      </div>
      <div className="profile-lists">
        {(overview ? collections.slice(0, 2) : collections).map((list) =>
          <button key={list.title} className="home-card profile-list" onClick={() => setCollection(list)}>
            <span className="profile-mosaic">{list.photos.map(({ image }, index) =>
              <img key={index} src={photoPath(image)} alt="" />)}</span>
            <span><strong>{list.title}<HomeIcon name="more" /></strong>
              <span><HomeIcon name="bookmark" />{list.names.length} địa điểm</span>{list.description}
            </span>
          </button>)}
      </div>
    </section>}

    {collection && <HomeDialog title={collection.title} onClose={() => setCollection(undefined)}>
      <p>{collection.description}</p>
      <ol className="profile-list-names">{collection.names.map((name) => <li key={name}>{name}</li>)}</ol>
    </HomeDialog>}
    {detail && <HomeDialog title={detail.name} onClose={() => setDetail(undefined)}>
      <img className="profile-full-photo" src={photoPath(detail.image)} alt={detail.name} />
      <p>{detail.district} · {detail.price}</p><p>{detail.description}</p>
    </HomeDialog>}
  </div>
}
