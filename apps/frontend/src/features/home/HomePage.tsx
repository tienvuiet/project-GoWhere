import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation } from 'react-router'
import { HomeHeader, HomeDialog } from './HomeHeader'
import { FavoriteButton, useFavorites } from './Favorites'
import { categories, places, reviews, steps, photoPath } from './homeData'
import type { Place, PlaceId } from './homeData'
import { Foliage, Flourish, HomeIcon } from './HomeGraphics'
import { footerInfo, HomeFooter } from './HomeFooter'
import { TrendingPlans } from './TrendingPlans'

const budgets = [
  { value: '0', label: 'Miễn phí' },
  { value: '100000', label: 'Tối đa 100.000đ' },
  { value: '200000', label: 'Tối đa 200.000đ' },
  { value: '300000', label: 'Tối đa 300.000đ' },
]
const emptySearch = { query: '', district: '', budget: '' }
const sampleOptions = places.slice(0, 3)
const sampleVotes: Partial<Record<PlaceId, number>> = { haven: 2, 'ba-toa': 1, bowling: 1 }

type Review = typeof reviews[number]
type Plan = { title: string; options: Place[] }
type Overlay = { kind: 'place'; place: Place } | { kind: 'review'; review: Review }
  | { kind: 'info'; id: keyof typeof footerInfo } | { kind: 'plan' }

function normalizeSearch(value: string) {
  return value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim()
}

function DemoBadge() {
  return <span className="home-demo"><HomeIcon name="photo" />Demo</span>
}

function Rating({ rating, count }: { rating: string; count?: string }) {
  return <strong className="home-rating"><HomeIcon name="star" />{rating}{count && ` (${count})`}</strong>
}

function Avatar({ type }: { type: Review['avatar'] | 'extra' }) {
  return <span className={`home-avatar home-avatar-${type}`} aria-hidden="true" />
}

function PlaceCard({ place, saved, onSave, onOpen }: { place: Place; saved: boolean; onSave: () => void; onOpen: () => void }) {
  return <article className="home-card home-place-card">
    <div className="home-card-media">
      <button type="button" className="home-photo-button" onClick={onOpen} aria-label={`Xem ${place.name}`}>
        <img src={photoPath(place.image)} alt="" width="640" height="426" />
      </button>
      <DemoBadge />
      <FavoriteButton label={place.name} saved={saved} onClick={onSave} />
    </div>
    <div className="home-place-body">
      <h3><button type="button" onClick={onOpen}>{place.name}</button></h3>
      <div className="home-place-meta"><Rating rating={place.rating} count={place.reviews} /><span className="home-meta-dot" />{place.category}</div>
      <div className="home-place-meta home-place-detail">
        <span><HomeIcon name="pin" />{place.district}</span><span className="home-price">{place.price}</span>
      </div>
      <span className={`home-tag home-tag-${place.tone}`}><HomeIcon name={place.tagIcon} />{place.tag}</span>
    </div>
  </article>
}

function ReviewCard({ review, saved, onSave, onOpen }: { review: Review; saved: boolean; onSave: () => void; onOpen: () => void }) {
  return <article className="home-card home-review-card">
    <div className="home-card-media">
      <button type="button" className="home-photo-button" onClick={onOpen} aria-label={`Xem bài viết của ${review.name}`}>
        <img src={photoPath(review.place.image)} alt="" width="640" height="426" loading="lazy" />
      </button>
      <DemoBadge />
      <FavoriteButton label={`bài viết của ${review.name}`} saved={saved} onClick={onSave} />
    </div>
    <div className="home-review-body">
      <div className="home-review-meta">
        <Avatar type={review.avatar} /><strong>{review.name}</strong><span className="home-meta-dot" />
        <span className="home-review-age">{review.age}</span><Rating rating={review.rating} />
      </div>
      <blockquote>{review.quote}</blockquote>
    </div>
  </article>
}

function PlanForm({ onCreate }: { onCreate: (plan: Plan) => void }) {
  const [title, setTitle] = useState('')
  const [selected, setSelected] = useState<PlaceId[]>([])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (title.trim() && selected.length) onCreate({ title: title.trim(), options: places.filter((place) => selected.includes(place.id)) })
  }

  return <form className="home-plan-form" onSubmit={submit}>
    <p>Đặt tên và chọn tối đa 3 địa điểm để bình chọn trên trang demo.</p>
    <label>Tên kế hoạch<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Cuối tuần đi đâu?" maxLength={70} required /></label>
    <fieldset>
      <legend>Địa điểm đề xuất</legend>
      {places.map((place) => <label key={place.id}>
        <input type="checkbox" checked={selected.includes(place.id)} disabled={selected.length === 3 && !selected.includes(place.id)}
          onChange={(event) => setSelected(event.target.checked ? [...selected, place.id] : selected.filter((id) => id !== place.id))} />{place.name}
      </label>)}
    </fieldset>
    <button type="submit" className="home-button home-button-primary" disabled={!title.trim() || !selected.length}>Tạo kế hoạch</button>
  </form>
}

function BackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    function updateVisibility() {
      setVisible(window.scrollY > 200)
    }
    updateVisibility()
    window.addEventListener('scroll', updateVisibility, { passive: true })
    return () => window.removeEventListener('scroll', updateVisibility)
  }, [])

  if (!visible) return null

  return <button type="button" className="home-back-top" aria-label="Về đầu trang" title="Về đầu trang"
    onClick={() => {
      window.scrollTo({ top: 0, behavior: 'instant' })
      document.getElementById('trang-chu')?.focus({ preventScroll: true })
    }}>
    <HomeIcon name="arrow" />
  </button>
}

export function Component() {
  const { hash, key } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.()
  }, [hash, key])
  const [draft, setDraft] = useState(emptySearch)
  const [search, setSearch] = useState(emptySearch)
  const [category, setCategory] = useState<string | null>(null)
  const { favorites, toggleFavorite } = useFavorites()
  const [savedOnly, setSavedOnly] = useState(false)
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [vote, setVote] = useState<PlaceId | null>(null)
  const explore = useRef<HTMLElement>(null)
  const planSection = useRef<HTMLElement>(null)
  const keyword = normalizeSearch(search.query)
  const shownPlaces = places.filter((place) => (
    (!category || place.category === category) && (!savedOnly || favorites.includes(place.id))
    && (!search.district || place.district === search.district)
    && (!search.budget || place.maxPrice <= Number(search.budget))
    && normalizeSearch(`${place.name} ${place.category} ${place.district}`).includes(keyword)
  ))
  const shownReviews = savedOnly ? reviews.filter((review) => favorites.includes(review.id)) : reviews

  function showAllPlaces() {
    setDraft(emptySearch)
    setSearch(emptySearch)
    setCategory(null)
    setSavedOnly(false)
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearch(draft)
    setCategory(null)
    setSavedOnly(false)
    explore.current?.scrollIntoView({ block: 'start' })
  }

  function createPlan(value: Plan) {
    setPlan(value)
    setVote(null)
    setOverlay(null)
    planSection.current?.scrollIntoView({ block: 'center' })
  }

  function showSaved() {
    showAllPlaces()
    setSavedOnly(true)
    explore.current?.scrollIntoView({ block: 'start' })
  }

  const openPlan = () => setOverlay({ kind: 'plan' })
  const planTitle = plan?.title ?? 'Cuối tuần này đi đâu?'
  const voteCount = (plan ? 0 : 4) + Number(vote !== null)
  const overlayTitle = overlay?.kind === 'place' ? overlay.place.name
    : overlay?.kind === 'review' ? `Trải nghiệm của ${overlay.review.name}`
      : overlay?.kind === 'info' ? footerInfo[overlay.id].title
        : 'Tạo kế hoạch nhóm'

  return <div className="home-page" id="trang-chu" tabIndex={-1}>
    <HomeHeader />

    <main>
      <section className="home-hero" aria-labelledby="home-hero-title">
        <div className="home-hero-photo"><img src={photoPath('friends')} alt="Nhóm bạn cùng xem điện thoại bên hồ" width="1500" height="750" fetchPriority="high" /></div>
        <div className="home-wrap home-hero-inner">
          <div className="home-hero-copy">
            <h1 id="home-hero-title">Đi đâu hôm nay?<br /><span>Cùng nhau chọn nhé!<Flourish /></span></h1>
            <p>Khám phá địa điểm thú vị, rủ bạn bè cùng bình chọn<br className="home-hero-break" /> và biến ý tưởng thành kế hoạch.</p>
            <form className="home-search" onSubmit={submitSearch} role="search" aria-label="Tìm địa điểm">
              <label className="home-search-query"><HomeIcon name="search" />
                <input type="search" aria-label="Bạn muốn đi đâu?" placeholder="Bạn muốn đi đâu?" value={draft.query}
                  onChange={(event) => setDraft({ ...draft, query: event.target.value })} />
              </label>
              <label className="home-search-select"><HomeIcon name="pin" />
                <select aria-label="Khu vực" value={draft.district} onChange={(event) => setDraft({ ...draft, district: event.target.value })}>
                  <option value="">Khu vực</option>
                  {places.map(({ district }) => <option key={district}>{district}</option>)}
                </select><HomeIcon name="down" />
              </label>
              <label className="home-search-select home-search-budget"><HomeIcon name="coins" />
                <select aria-label="Ngân sách" value={draft.budget} onChange={(event) => setDraft({ ...draft, budget: event.target.value })}>
                  <option value="">Ngân sách</option>
                  {budgets.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select><HomeIcon name="down" />
              </label>
              <button type="submit" className="home-button home-button-primary" aria-label="Tìm kiếm"><HomeIcon name="search" /></button>
            </form>
            <div className="home-hero-actions">
              <button type="button" className="home-button home-button-primary" onClick={openPlan}><HomeIcon name="group" />Tạo kế hoạch nhóm</button>
              <a className="home-button home-button-light" href="#kham-pha"><HomeIcon name="compass" />Khám phá địa điểm</a>
            </div>
          </div>
        </div>
      </section>

      <div className="home-wrap">
        <ol className="home-steps" aria-label="Các bước lên kế hoạch">
          {steps.map(({ title, description, icon, tone }, index) => <li key={title}>
            <span className={`home-step-icon home-step-${tone}`}><HomeIcon name={icon} /></span>
            <span><strong>{title}</strong><small>{description}</small></span>
            {index < steps.length - 1 && <span className="home-step-next"><HomeIcon name="next" /></span>}
          </li>)}
        </ol>

        <section className="home-explore" id="kham-pha" aria-labelledby="home-explore-title" ref={explore}>
          <div className="home-section-heading">
            <h2 className="home-underlined" id="home-explore-title">{savedOnly ? 'Địa điểm đã lưu' : 'Khám phá theo cách của bạn'}</h2>
            <button type="button" className="home-text-button" onClick={showAllPlaces}>Xem tất cả địa điểm <HomeIcon name="arrow" /></button>
          </div>
          <div className="home-categories" id="danh-muc" role="group" aria-label="Danh mục địa điểm">
            {categories.map(({ name, icon, color }, index) => <button type="button" key={name} aria-pressed={category === name}
              className={`home-category home-category-${color}${category === name || (!category && !savedOnly && index === 0) ? ' home-category-highlight' : ''}`}
              onClick={() => { setCategory(category === name ? null : name); setSavedOnly(false) }}><HomeIcon name={icon} />{name}</button>)}
          </div>
          {(keyword || search.district || search.budget || category || savedOnly) &&
            <p className="home-results" role="status">{shownPlaces.length} địa điểm {savedOnly ? 'đã lưu' : 'phù hợp'}</p>}
          {shownPlaces.length ? <div className="home-places-grid">
            {shownPlaces.map((place) => <PlaceCard key={place.id} place={place} saved={favorites.includes(place.id)}
              onSave={() => toggleFavorite(place.id)} onOpen={() => setOverlay({ kind: 'place', place })} />)}
          </div> : <div className="home-empty">
            <p>{savedOnly ? 'Bạn chưa lưu địa điểm nào.' : 'Chưa tìm thấy địa điểm phù hợp.'}</p>
            <button type="button" className="home-text-button" onClick={showAllPlaces}>Khám phá tất cả địa điểm <HomeIcon name="arrow" /></button>
          </div>}
        </section>
      </div>

      <section className="home-plan-band" id="ke-hoach" ref={planSection} aria-labelledby="home-plan-title">
        <Foliage />
        <div className="home-wrap home-plan-inner">
          <div className="home-plan-copy">
            <h2 id="home-plan-title">Đi cùng hội bạn dễ hơn<Flourish /></h2>
            <p>Từ ý tưởng đơn giản đến một kế hoạch hoàn chỉnh:<br className="home-plan-break" /> Tạo nhóm, mời bạn bè, cùng bình chọn địa điểm,<br className="home-plan-break" /> chốt kế hoạch và sẵn sàng trải nghiệm.</p>
            <button type="button" className="home-button home-button-primary" onClick={openPlan}><HomeIcon name="group" />Tạo kế hoạch cùng bạn bè <HomeIcon name="arrow" /></button>
          </div>
          <div className="home-plan-preview">
            <Flourish />
            <span className="home-plan-demo">{plan ? 'Kế hoạch của bạn (Demo)' : 'Kế hoạch mẫu (Demo)'}</span>
            <div className="home-preview-heading">
              <h3>{planTitle}</h3>
              {!plan && <div className="home-plan-people"><span><Avatar type="minh" /><Avatar type="quang" /><Avatar type="bao" /><Avatar type="extra" /></span><small>4 thành viên</small></div>}
              <span className="home-plan-status"><HomeIcon name="vote" />Đang bình chọn</span>
            </div>
            <div className="home-votes" aria-label={`Bình chọn cho ${planTitle}`}>
              {(plan?.options ?? sampleOptions).map((place, index) => {
                const count = (plan ? 0 : sampleVotes[place.id] ?? 0) + Number(vote === place.id)
                const percent = voteCount ? Math.round(count / voteCount * 100) : 0
                return <button type="button" className={`home-vote home-vote-${index}`} key={place.id} aria-pressed={vote === place.id}
                  aria-label={`Bình chọn ${place.name}, ${percent}%`} onClick={() => setVote(vote === place.id ? null : place.id)}>
                  <img src={photoPath(place.image)} alt="" width="640" height="426" loading="lazy" />
                  <strong>{place.name}</strong>
                  <span className="home-vote-result"><span className="home-vote-track"><span style={{ width: `${percent}%` }} /></span><span>{percent}%</span></span>
                </button>
              })}
            </div>
          </div>
        </div>
      </section>

      <TrendingPlans />

      <section className="home-wrap home-community" id="cong-dong" aria-labelledby="home-community-title">
        <div className="home-section-heading">
          <h2 id="home-community-title">{savedOnly ? 'Bài viết đã lưu' : 'Cảm hứng từ cộng đồng'}<Flourish /></h2>
          <span className="home-community-pill"><HomeIcon name="group" />Trải nghiệm cộng đồng</span>
        </div>
        {shownReviews.length ? <div className="home-community-grid">
          {shownReviews.map((review) => <ReviewCard key={review.id} review={review} saved={favorites.includes(review.id)}
            onSave={() => toggleFavorite(review.id)} onOpen={() => setOverlay({ kind: 'review', review })} />)}
        </div> : <p className="home-empty">Bạn chưa lưu bài viết nào.</p>}
      </section>
    </main>

    <HomeFooter onSaved={showSaved} onInfo={(id) => setOverlay({ kind: 'info', id })} />
    <BackToTop />

    {overlay && <HomeDialog title={overlayTitle} onClose={() => setOverlay(null)}>
      {overlay.kind === 'place' && <>
        <img className="home-dialog-photo" src={photoPath(overlay.place.image)} alt={overlay.place.name} width="640" height="426" />
        <div className="home-place-meta"><Rating rating={overlay.place.rating} count={overlay.place.reviews} /><span className="home-meta-dot" />{overlay.place.district}<span className="home-meta-dot" />{overlay.place.price}</div>
        <p>{overlay.place.description}</p>
      </>}
      {overlay.kind === 'review' && <>
        <img className="home-dialog-photo" src={photoPath(overlay.review.place.image)} alt={overlay.review.place.name} width="640" height="426" />
        <p><strong>{overlay.review.place.name}</strong></p><blockquote>{overlay.review.quote}</blockquote>
      </>}
      {overlay.kind === 'info' && <p>{footerInfo[overlay.id].description}</p>}
      {overlay.kind === 'plan' && <PlanForm onCreate={createPlan} />}
    </HomeDialog>}
  </div>
}
