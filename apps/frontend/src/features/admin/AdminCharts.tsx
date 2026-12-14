import { useId } from 'react'
import { AdminIcon } from './AdminIcon'
import { formatNumber, periodSamples } from './adminSamples'
import type { Period } from './adminSamples'

const plotTop = 30
const plotBottom = 178
const accountMax = 140000
const reportMax = 300

function Grid({ min, max, step, left, right }: { min: number; max: number; step: number; left: number; right: number }) {
  const ticks = Array.from({ length: (max - min) / step + 1 }, (_, index) => min + index * step)

  return ticks.map((tick) => {
    const y = plotBottom - (tick - min) / (max - min) * (plotBottom - plotTop)
    return <g key={tick}>
      <line className="admin-chart-grid" x1={left} x2={right} y1={y} y2={y} />
      <text x={left - 10} y={y + 4} textAnchor="end">{formatNumber.format(tick)}</text>
    </g>
  })
}

function GrowthChart({ period }: { period: Period }) {
  const gradientId = useId()
  const { dates, accounts, accountMin } = periodSamples[period]
  const points = accounts.map((value, index) => ({
    x: 85 + index * 78,
    y: plotBottom - (value - accountMin) / (accountMax - accountMin) * (plotBottom - plotTop),
    date: dates[index],
    value,
  }))
  const first = points[0]!
  const last = points[points.length - 1]!
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ')

  return <svg className="admin-chart" viewBox="0 0 590 204" role="img"
    aria-label={`Tài khoản đã xác thực tăng từ ${formatNumber.format(first.value)} lên ${formatNumber.format(last.value)} trong ${period} ngày`}>
    <defs>
      <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0%" stopColor="#12bc69" stopOpacity=".24" />
        <stop offset="100%" stopColor="#12bc69" stopOpacity=".035" />
      </linearGradient>
    </defs>
    <Grid min={accountMin} max={accountMax} step={10000} left={65} right={585} />
    <polygon points={`${first.x},${plotBottom} ${line} ${last.x},${plotBottom}`} fill={`url(#${gradientId})`} />
    <polyline points={line} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
    {points.map(({ x, y, date, value }) => <g key={date}>
      <circle cx={x} cy={y} r={x === last.x ? 6 : 4.5} fill="#fff" stroke="currentColor" strokeWidth="3">
        <title>{`${date} · ${formatNumber.format(value)} tài khoản`}</title>
      </circle>
      <text x={x} y="199" textAnchor="middle">{date}</text>
    </g>)}
    <g transform={`translate(${last.x - 46},${last.y - 45})`}>
      <rect width="80" height="29" rx="7" fill="currentColor" />
      <path d="M39.5 28h13l-6.5 7Z" fill="currentColor" />
      <text className="admin-chart-callout" x="40" y="19" textAnchor="middle">{formatNumber.format(last.value)}</text>
    </g>
  </svg>
}

function ModerationChart({ period }: { period: Period }) {
  const { dates, reviewed, received } = periodSamples[period]

  return <svg className="admin-chart" viewBox="0 0 560 204" role="img"
    aria-label={`Biểu đồ số nội dung công khai đã xử lý và tiếp nhận trong ${period} ngày`}>
    <Grid min={0} max={reportMax} step={50} left={35} right={554} />
    {dates.map((date, index) => {
      const x = 73 + index * 73
      const done = reviewed[index] ?? 0
      const incoming = received[index] ?? 0
      return <g key={date}>
        <title>{`${date} · Đã xử lý ${done} · Tiếp nhận ${incoming}`}</title>
        {[done, incoming].map((value, bar) => {
          const barX = x - 25 + bar * 25
          const barHeight = value / reportMax * (plotBottom - plotTop)
          const y = plotBottom - barHeight
          return <g key={bar}>
            <path className={bar ? 'admin-chart-incoming' : 'admin-chart-processed'}
              d={`M${barX} ${plotBottom}V${y + 4}q0-4 4-4h17q4 0 4 4V${plotBottom}Z`} />
            <text className={bar ? undefined : 'admin-chart-value'} x={barX + 12.5} y={y - 7} textAnchor="middle">{value}</text>
          </g>
        })}
        <text x={x} y="199" textAnchor="middle">{date}</text>
      </g>
    })}
  </svg>
}

export function AdminCharts({ period }: { period: Period }) {
  return <div className="admin-charts">
    <section className="admin-panel admin-chart-panel" aria-labelledby="admin-growth-title">
      <h2 id="admin-growth-title"><AdminIcon name="trend" />Tăng trưởng tài khoản (tổng hợp)</h2>
      <GrowthChart period={period} />
    </section>
    <section className="admin-panel admin-chart-panel" aria-labelledby="admin-content-title">
      <div className="admin-panel-heading">
        <h2 id="admin-content-title"><AdminIcon name="bars" />Nội dung công khai được xử lý</h2>
        <ul className="admin-legend" aria-label="Chú giải"><li>Đã xử lý</li><li>Tiếp nhận</li></ul>
      </div>
      <ModerationChart period={period} />
    </section>
  </div>
}
