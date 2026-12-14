import type { ReactNode } from 'react'
import { AuthIcon } from '../auth/pages/AuthGraphics'

const icons = {
  logout: <path d="M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5" />,
  camera: <><path d="M3 6h5l2-3h4l2 3h5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13" r="4" /></>,
  share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m9 10.5 6-4m-6 7 6 4" /></>,
  review: <path d="m12 2 3 6.5 7 1-5 5 1 7-6-3.5-6 3.5 1-7-5-5 7-1Z" />,
  home: <path fill="currentColor" stroke="none" d="M2 11 12 2l10 9h-3v10h-5v-6h-4v6H5V11Z" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4" /></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  users: <><circle cx="9" cy="7" r="3" /><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2H2Zm15-16a3 3 0 0 1 0 6m2 4a4 4 0 0 1 3 4v2h-3" /></>,
  bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" />,
  coins: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v4c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c-1.2.5-2 1.3-2 2v4c0 1.7 3.6 3 8 3s8-1.3 8-3v-4m-16 0c0 1.7 3.6 3 8 3 4 0 7.4-1.1 7.9-2.5" /></>,
  compass: <><circle cx="12" cy="12" r="10" /><path d="m15.5 8.5-2 5-5 2 2-5Z" /></>,
  down: <path d="m7 10 5 5 5-5" />,
  next: <path d="m9 5 7 7-7 7" />,
  food: <path fill="currentColor" stroke="none" d="M4 2a1 1 0 0 1 1 1v4h1V3a1 1 0 0 1 2 0v4h1V3a1 1 0 0 1 2 0v5a4 4 0 0 1-3 3.9V21a1.5 1.5 0 0 1-3 0v-9.1A4 4 0 0 1 2 8V3a1 1 0 0 1 2 0Zm15 0c-3.3 0-5.5 4.2-5.5 8.3V13h3v8a1.5 1.5 0 0 0 3 0V2Z" />,
  coffee: <><path fill="currentColor" stroke="none" d="M3 6h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z" /><path d="M17 7h2a2.5 2.5 0 1 1 0 5h-2M2 20h19M10 3h1" /></>,
  game: <><path d="M7.5 6h9c2.4 0 3.3 1.7 4 4l1.4 5.5a2.2 2.2 0 0 1-3.5 2.3L15 15H9l-3.4 2.8a2.2 2.2 0 0 1-3.5-2.3L3.5 10c.7-2.3 1.6-4 4-4Z" /><path d="M7.5 9v4m-2-2h4M16 10h.1m2.4 2h.1" /></>,
  tree: <path fill="currentColor" stroke="none" d="M12 1 5 9h3l-5 6h4l-3 4h6v4h4v-4h6l-3-4h4l-5-6h3Z" />,
  photo: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="m3 17 5-5 3 3 5-7 5 6" /><path d="M8 7h.01" /></>,
  more: <path strokeWidth="3" d="M4 12h.01m8 0h.01m8 0h.01" />,
  star: <path fill="currentColor" stroke="none" d="m12 1.7 3.1 6.4 7.1 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7.1-1Z" />,
  heart: <path d="M20.8 4.7a5.4 5.4 0 0 0-7.6 0L12 5.9l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.7a5.4 5.4 0 0 0 0-7.6Z" />,
  leaf: <><path d="M5 19C-1 9 13 9 19 3c3 11-1 17-10 17m-3 2c1-6 4-9 8-12" /><path opacity=".3" fill="currentColor" stroke="none" d="M7 19C0 10 13 9 19 3c3 11-1 17-10 17Z" /></>,
  flame: <path fill="currentColor" stroke="none" d="M13 1c2 6 7 9 7 14a8 8 0 1 1-16 0c0-3 1.5-6 4-8-.2 3 1 4.5 2.3 5 2-2 3.5-6 2.7-11Zm-1 12c-.1 1.5-4 3.1-4 6a4 4 0 0 0 8 0c0-2.2-1.5-4.4-4-6Z" />,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  bookmark: <path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5Z" />,
  pencil: <><path d="m5 16 12-12 3 3L8 19l-4 1 1-4Zm10-10 3 3M3 22h18" /></>,
  phone: <path d="M8 3H5C0 3 3 12 7 16s13 7 13 2v-3l-5-2-2 2a12 12 0 0 1-5-5l2-2Z" />,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  facebook: <><circle cx="12" cy="12" r="12" fill="#087cff" stroke="none" /><path fill="white" stroke="none" d="M14 24v-9h3l.5-3.5H14V9.2c0-1 .5-1.6 1.7-1.6H18V4.5c-.7-.2-1.6-.2-2.6-.2-2.9 0-4.7 1.8-4.7 4.8v2.4H8V15h2.7v9Z" /></>,
  instagram: <><rect width="24" height="24" rx="7" fill="#e0358c" stroke="none" /><rect x="4.5" y="4.5" width="15" height="15" rx="4" stroke="white" /><circle cx="12" cy="12" r="3.5" stroke="white" /><path d="M16.5 7.5h.01" stroke="white" strokeWidth="2.5" /></>,
  tiktok: <path fill="currentColor" stroke="none" d="M17 2c.4 2.9 2 4.5 5 4.8v3.7a9 9 0 0 1-5-1.5v7.5a6.5 6.5 0 1 1-6.5-6.5c.4 0 .8 0 1.2.1v3.8a3 3 0 1 0 1.6 2.6V2Z" />,
  youtube: <><rect x="0" y="3" width="24" height="18" rx="5" fill="#ff1323" stroke="none" /><path fill="white" stroke="none" d="m10 7 7 5-7 5Z" /></>,
} satisfies Record<string, ReactNode>

const sharedIcons = {
  user: 'user', lock: 'lock',
  arrow: 'arrow', calendar: 'calendar', group: 'group', mail: 'mail', pinFill: 'pin', vote: 'vote',
} as const

export type HomeIconName = keyof typeof icons | keyof typeof sharedIcons

export function HomeIcon({ name }: { name: HomeIconName }) {
  if (name in sharedIcons) return <AuthIcon name={sharedIcons[name as keyof typeof sharedIcons]} />

  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {icons[name as keyof typeof icons]}
  </svg>
}

export function HomeBrand() {
  return <span className="home-brand"><HomeIcon name="pinFill" />GoWhere</span>
}

export function Flourish({ className = '' }: { className?: string }) {
  return <span className={`home-flourish ${className}`} aria-hidden="true"><i /><i /><i /></span>
}

export function Foliage() {
  return <span className="home-foliage" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
}
