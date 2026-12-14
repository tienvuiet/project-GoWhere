import { useState } from 'react'
import { HomeIcon } from './HomeGraphics'
import { HomeDialog } from './HomeHeader'
import { photoPath, trendingPlans } from './homeData'

type Plan = typeof trendingPlans[number]

function PlanCover({ image }: { image: Plan['image'] }) {
  if (image === 'cafe' || image === 'lake' || image === 'bowling' || image === 'hotpot') {
    return <img className="home-trend-cover" src={photoPath(image)} alt="" loading="lazy" />
  }
  return <div className={`home-trend-cover home-trend-${image}`} />
}

function PlanDetails({ plan }: { plan: Plan }) {
  return <div className="home-trend-details">
    <span><HomeIcon name="users" />{plan.members} thành viên</span>
    <span><HomeIcon name="calendar" />{plan.date}</span>
    <span><HomeIcon name="pin" />{plan.location}</span>
  </div>
}

export function TrendingPlans() {
  const [expanded, setExpanded] = useState(false)
  const [selected, setSelected] = useState<Plan | null>(null)
  const visiblePlans = expanded ? trendingPlans : trendingPlans.slice(0, 4)

  return <section className="home-wrap home-trending" aria-labelledby="home-trending-title">
    <div className="home-section-heading">
      <div className="home-trend-heading">
        <span aria-hidden="true">🔥</span>
        <div>
          <h2 id="home-trending-title">Kế hoạch đang thịnh hành</h2>
          <p>Những kế hoạch được nhiều người quan tâm và tham gia nhất trên GoWhere.</p>
        </div>
      </div>
      <button type="button" className="home-text-button" aria-expanded={expanded} aria-controls="home-trend-list"
        onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Thu gọn' : 'Xem tất cả kế hoạch'} <HomeIcon name="arrow" />
      </button>
    </div>
    <div className="home-trend-grid" id="home-trend-list">
      {visiblePlans.map((plan, index) => <article className="home-card home-trend-card" key={plan.title}>
        <div className="home-card-media">
          <PlanCover image={plan.image} />
          {index < 4 && <span className="home-hot"><HomeIcon name="flame" />Hot</span>}
        </div>
        <div className="home-trend-body">
          <h3>{plan.title}</h3>
          <PlanDetails plan={plan} />
          <button type="button" className="home-button" aria-label={`Xem kế hoạch ${plan.title}`} onClick={() => setSelected(plan)}>
            Xem kế hoạch <HomeIcon name="arrow" />
          </button>
        </div>
      </article>)}
    </div>
    {selected && <HomeDialog title={selected.title} onClose={() => setSelected(null)}>
      <PlanCover image={selected.image} />
      <PlanDetails plan={selected} />
      <p><strong>Lịch trình mẫu</strong></p>
      <p>{selected.itinerary}</p>
    </HomeDialog>}
  </section>
}
