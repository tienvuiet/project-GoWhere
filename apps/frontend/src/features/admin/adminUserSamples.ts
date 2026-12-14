import { searchable } from './AdminShared'
import { totalReports } from './adminSamples'

import { initialRecord } from './userModeration'
import type { Changes, UserStatus } from './userModeration'
export const totals = { users: 128430, active: 122986, restricted: 1368, suspended: 482, reports: totalReports }

export const emptyFilters = { query: '', status: '', from: '', to: '', warnings: '', reported: '', sort: 'newest' }
export type UserFilters = typeof emptyFilters

// Keep the demo small. IDs increase with registration time, so paging doesn't require sorting all accounts.
const examples: [string, string, number, UserStatus, number, number, string][] = [
  ['Nguyễn Thảo Vy', 'thaovy.ng', 1, 'active', 0, 0, '11/12/2026 14:32'],
  ['Trần Minh Khoa', 'minhkhoa.tran', 2, 'restricted', 2, 1, '11/12/2026 09:17'],
  ['Lê Hải Yến', 'haiyen.le', 3, 'suspended', 3, 5, '10/12/2026 22:41'],
  ['Phạm Đức Anh', 'ducanh.pham', 4, 'banned', 5, 12, '28/11/2026 19:20'],
  ['Vũ Thu Trang', 'thutrang.vu', 5, 'active', 0, 1, '11/12/2026 13:05'],
  ['Đặng Quốc Huy', 'quochuy.dang', 6, 'active', 1, 0, '11/12/2026 08:47'],
  ['Bùi Ngọc Mai', 'ngocmai.bui', 0, 'restricted', 2, 3, '11/12/2026 12:18'],
  ['Hoàng Quốc Bảo', 'quocbao.hoang', 0, 'active', 0, 0, '10/12/2026 17:56'],
]

const names = [
  'Nguyễn Minh Anh',
  'Trần Quốc Bảo',
  'Lê Thu Hà',
  'Phạm Đức Long',
  'Vũ Khánh Linh',
  'Đỗ Hoàng Nam',
  'Ngô Quỳnh Trang',
  'Mai Tuấn Kiệt',
  'Lê Ngọc Hân',
  'Dương Hữu Phúc',
  'Đặng Phương Thảo',
  'Phan Thành Đạt',
  'Võ Hoài An',
  'Cao Quang Vinh',
  'Đinh Hồng Nhung',
  'Bùi Nhật Minh',
  'Hà Mỹ Duyên',
  'Ngô Đức Hiếu',
]

const profiles = [
  ...examples.map(([name, username, portrait]) => ({ name, username, portrait })),
  ...names.map((name, i) => ({ name, username: searchable(name).split(' ').slice(1).join(''), portrait: (i % 6) + 1 })),
].map((profile) => ({ ...profile, key: searchable(profile.name) }))

const remaining = totals.users - examples.length
const activeEnd = totals.active - examples.filter((row) => row[3] === 'active').length
const restrictedEnd = activeEnd + totals.restricted - examples.filter((row) => row[3] === 'restricted').length
const suspendedEnd = restrictedEnd + totals.suspended - examples.filter((row) => row[3] === 'suspended').length

export function originalStatus(id: number): UserStatus {
  const example = examples[totals.users - id]
  if (example) return example[3]
  // A coprime stride distributes the status groups across pages without changing their totals.
  const rank = (id * 7919) % remaining
  if (rank < activeEnd) return 'active'
  if (rank < restrictedEnd) return 'restricted'
  return rank < suspendedEnd ? 'suspended' : 'banned'
}

function account(id: number, changes: Changes) {
  const index = totals.users - id
  const example = examples[index]
  const profile = profiles[example ? index : examples.length + ((remaining - id) % names.length)]!
  const username = example ? profile.username : profile.username + id
  const status = originalStatus(id)
  return {
    id,
    name: profile.name,
    key: profile.key,
    portrait: profile.portrait,
    username,
    email: username + '@example.com',
    status: changes[id]?.status ?? status,
    warnings: changes[id]?.warnings ?? example?.[4] ?? (status === 'active' ? id % 2 : 2 + (id % 4)),
    reports: example?.[5] ?? (id % 5 === 0 ? 1 + (id % 7) : 0),
    registered: Date.UTC(2026, 10, 25, 10, 24) - (Math.min(index, examples.length) * 7313 + index * 13) * 60000,
  }
}

function dateTime(timestamp: number) {
  const iso = new Date(timestamp).toISOString()
  return iso.slice(0, 10).split('-').reverse().join('/') + ' ' + iso.slice(11, 16)
}

export function getUser(id: number, changes: Changes) {
  const user = account(id, changes)
  return {
    record: changes[id] ?? initialRecord(id, user.status, user.warnings),
    reviews: (id * 7) % 67,
    photos: (id * 11) % 109,
    groups: id % 12,
    ...user,
    joined: dateTime(user.registered),
    lastActive: examples[totals.users - id]?.[6] ?? dateTime(Date.UTC(2026, 11, 11) - (id % 13000) * 60000),
    phone: '09******' + String(id).padStart(2, '0').slice(-2),
    verified: id % 13 !== 0,
    role: id % 101 === 0 ? 'ADMIN' : id % 31 === 0 ? 'MODERATOR' : 'USER',
  }
}

export type AdminUser = ReturnType<typeof getUser>

export function findUsers(filters: UserFilters, changes: Changes, limit = totals.users) {
  const query = searchable(filters.query.trim()).replace(/^#/, '')
  const start = filters.from ? Date.parse(filters.from) : -Infinity
  const end = filters.to ? Date.parse(filters.to) + 86400000 : Infinity
  const ids: number[] = []
  const byReports = filters.sort === 'reports'
  const buckets: number[][] = []
  const unfiltered =
    !query && !filters.from && !filters.to && !filters.status && !filters.warnings && !filters.reported && !byReports
  for (let i = 0; i < totals.users && ids.length < limit; i++) {
    const id = filters.sort === 'oldest' ? i + 1 : totals.users - i
    if (!unfiltered) {
      const user = account(id, changes)
      if (filters.status && user.status !== filters.status) continue
      if (user.registered < start || user.registered >= end) continue
      if (filters.warnings && Math.min(3, user.warnings) !== Number(filters.warnings)) continue
      if (filters.reported && user.reports > 0 !== (filters.reported === 'yes')) continue
      if (
        query &&
        !user.key.includes(query) &&
        !('@' + user.username).includes(query) &&
        !user.email.includes(query) &&
        !String(id).includes(query)
      )
        continue
      if (byReports) {
        const bucket = (buckets[user.reports] ??= [])
        bucket.push(id)
        continue
      }
    }
    ids.push(id)
  }
  return byReports ? buckets.reverse().flat().slice(0, limit) : ids
}
