import type { AdminIconName } from '../AdminIcon'

export const root = '/admin/places'
export const publication = { ACTIVE: 'Đang hiển thị', HIDDEN: 'Đang ẩn', DRAFT: 'Bản nháp', ARCHIVED: 'Đã lưu trữ' }
export const business = {
  OPERATIONAL: 'Đang hoạt động',
  TEMPORARILY_CLOSED: 'Tạm ngừng kinh doanh',
  PERMANENTLY_CLOSED: 'Đóng cửa vĩnh viễn',
  UNKNOWN: 'Chưa xác minh',
}
export const reportStates = ['Chờ xử lý', 'Đang xác minh', 'Đã xử lý', 'Từ chối']
export const weekdays = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật']
export const number = (n: number) => n.toLocaleString('vi-VN')
export const date = (t: number) =>
  new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
export const timestamp = (t: number) =>
  new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' · ' + date(t)
export function relative(t: number) {
  const m = Math.floor((Date.now() - t) / 60000)
  return m < 1 ? 'Vừa xong' : m < 60 ? m + ' phút trước' : m < 1440 ? Math.floor(m / 60) + ' giờ trước' : date(t)
}
export type Category = { id: number; parent: number; icon: AdminIconName; name: string; hidden: boolean }
export type Source = {
  id: number
  name: string
  type: string
  reference: string
  rights: string
  verified: boolean
  updated: number
}
export type Report = {
  id: number
  place: number
  author: string
  reason: string
  detail: string
  state: number
  submitted: number
  note: string
  evidence?: string
}
export type Schedule = { mode: 'open' | 'closed' | 'all'; slots: [string, string][] }
export type Photo = { url: string; credit: string; uploaded: number; community?: boolean }
export type Activity = { action: string; by: string; time: number; change: string; reason: string }
export type Place = {
  id: number
  name: string
  category: number
  description: string
  phone: string
  website: string
  city: string
  ward: string
  address: string
  lat: string
  lng: string
  min: string
  max: string
  photos: Photo[]
  hours: Schedule[]
  specialHours: string
  source: number
  reference: string
  verified: string
  status: keyof typeof publication
  operation: keyof typeof business
  updated: number
  stars: number
  reviews: number
  views: number
  likes: number
  hiddenReviews: number[]
  history: Activity[]
}
export const address = (p: Place) => [p.address, p.ward, p.city].filter(Boolean).join(', ')
export const price = (p: Place) =>
  [p.min, p.max]
    .filter(Boolean)
    .map((v) => number(+v) + ' ₫')
    .join(' – ') || 'Chưa cập nhật'
export const dayText = (d: Schedule) =>
  d.mode === 'closed' ? 'Đóng cửa' : d.mode === 'all' ? 'Mở 24 giờ' : d.slots.map((slot) => slot.join(' – ')).join(', ')
export const cover = (p: Place) => p.photos.find((photo) => !photo.community)?.url
export function swap<T>(list: T[], a: number, b: number) {
  const copy = [...list]
  copy.splice(b, 0, ...copy.splice(a, 1))
  return copy
}

const groups: [AdminIconName, string, ...string[]][] = [
  ['store', 'Ăn uống', 'Nhà hàng', 'Quán ăn', 'Buffet'],
  ['cup', 'Cà phê & đồ uống', 'Cà phê', 'Trà sữa', 'Quán trà'],
  ['ticket', 'Vui chơi & giải trí', 'Rạp chiếu phim', 'Bowling', 'Karaoke', 'Khu vui chơi', 'Giải trí'],
  ['tree', 'Tham quan & ngoài trời', 'Công viên', 'Bảo tàng', 'Di tích', 'Điểm tham quan'],
]
export const initialCategories: Category[] = groups.flatMap(([icon, ...names], i) =>
  names.map((name, j) => ({ id: (i + 1) * 10 + j, name, parent: j ? (i + 1) * 10 : 0, icon, hidden: false }))
)

const day = 86400000
const now = Date.now()
export const initialSources: Source[] = [
  ['Ban quản trị GoWhere', 'Nhập thủ công', 'Khảo sát thực địa', 'GoWhere sở hữu nội dung khảo sát.'],
  ['OpenStreetMap', 'Dữ liệu mở', 'openstreetmap.org', '© OpenStreetMap contributors · ODbL'],
  ['Bản đồ Việt', 'API bên ngoài', 'Danh bạ địa điểm', 'Ghi nguồn Bản đồ Việt khi hiển thị địa chỉ.'],
  ['Cộng đồng Du lịch Hà Nội', 'Đối tác', 'Hồ sơ đối tác Hà Nội', 'Ghi tên đối tác theo thỏa thuận.'],
].map(([name, type, reference, rights], i) => ({
  id: i + 1,
  name: name!,
  type: type!,
  reference: reference!,
  rights: rights!,
  verified: i !== 2,
  updated: now - (i + 1) * day,
}))

export function blankPlace(id: number): Place {
  return {
    id,
    name: '',
    category: 0,
    description: '',
    phone: '',
    website: '',
    city: 'Hà Nội',
    ward: '',
    address: '',
    lat: '21.02851',
    lng: '105.80482',
    min: '',
    max: '',
    photos: [],
    source: 1,
    reference: '',
    verified: '',
    specialHours: '',
    hours: weekdays.map((_, i) => ({ mode: 'open', slots: [['07:00', i < 5 ? '22:00' : '23:00']] })),
    status: 'ACTIVE',
    operation: 'UNKNOWN',
    updated: Date.now(),
    stars: 0,
    reviews: 0,
    views: 0,
    likes: 0,
    hiddenReviews: [],
    history: [],
  }
}

const samples: [string, number, string, string, number, number, number, number, number, string][] = [
  [
    'Mây Coffee',
    21,
    'Cầu Giấy',
    '28 Trần Thái Tông',
    4.8,
    326,
    5,
    21.034,
    105.789,
    'Quán cà phê nhiều cây xanh với sân nhỏ và góc đọc sách yên tĩnh. Có chỗ ngồi ngoài trời và bàn dài cho nhóm bạn.',
  ],
  [
    'Bếp Nhà',
    11,
    'Đống Đa',
    '16 Hoàng Cầu',
    4.7,
    218,
    18,
    21.018,
    105.821,
    'Mâm cơm gia đình với các món Việt theo mùa trong không gian ấm cúng.',
  ],
  [
    'Green Garden',
    34,
    'Tây Hồ',
    '52 Quảng Bá',
    4.6,
    154,
    42,
    21.064,
    105.826,
    'Khu vui chơi ngoài trời với sân cỏ và cầu trượt cho trẻ nhỏ.',
  ],
  [
    'Cinema Center',
    31,
    'Hai Bà Trưng',
    '88 Bạch Mai',
    4.5,
    482,
    72,
    21.003,
    105.851,
    'Rạp chiếu phim với nhiều phòng chiếu và khu chờ rộng rãi.',
  ],
  [
    'The Weekend Space',
    35,
    'Ba Đình',
    '24 Liễu Giai',
    4.4,
    96,
    128,
    21.034,
    105.812,
    'Không gian âm nhạc trên sân thượng với góc nhìn toàn cảnh thành phố.',
  ],
  [
    'Nắng Kafe',
    21,
    'Thanh Xuân',
    '12 Nguyễn Tuân',
    4.9,
    187,
    190,
    20.999,
    105.803,
    'Không gian tràn ngập ánh sáng, phục vụ cà phê rang mộc và bánh ngọt.',
  ],
  [
    'Hồ Hoàn Kiếm',
    44,
    'Hoàn Kiếm',
    'Đinh Tiên Hoàng',
    4.8,
    1240,
    300,
    21.028,
    105.852,
    'Điểm dạo bộ ven hồ giữa trung tâm Hà Nội.',
  ],
  [
    'Góc Phố Xưa',
    11,
    'Long Biên',
    '68 Nguyễn Văn Cừ',
    4.6,
    132,
    410,
    21.046,
    105.875,
    'Nhà hàng món Việt với đèn mây tre và khu vực ngồi cho nhóm đông.',
  ],
  [
    'Sân chơi Strike',
    32,
    'Hà Đông',
    '10 Trần Phú',
    4.3,
    72,
    520,
    20.975,
    105.781,
    'Sân bowling trong nhà với nhiều đường chơi cho nhóm bạn.',
  ],
]
const names = [
  'An Nhiên',
  'Gió Mới',
  'Mộc',
  'Bình Minh',
  'Hạ',
  'Sông Hồng',
  'Ban Mai',
  'Hương Việt',
  'Lá',
  'Hoàng Gia',
  'Vòm Xanh',
  'Đồng Quê',
  'Hướng Dương',
  'Mùa Thu',
  'An Bình',
  'Phố Nhỏ',
]
const prefixes = ['Cà phê', 'Bếp', 'Vườn', 'Rạp phim', 'Sân thượng', 'Tiệm trà', 'Khu du lịch', 'Nhà hàng', 'Bowling']
export function samplePlaces(): Place[] {
  return Array.from({ length: 1248 }, (_, i) => {
    const kind = i % 9
    const [title, category, , , stars, reviews, minutes, , , description] = samples[kind]!
    const [, , ward, street, , , , lat, lng] = samples[(kind + Math.floor(i / 144)) % 9]!
    const name = i < 9 ? title : [prefixes[kind], names[Math.floor(i / 9) % 16], '–', ward].join(' ')
    const updated = now - (i < 9 ? minutes : i * 90) * 60000
    return {
      ...blankPlace(i + 1),
      name,
      ward,
      category,
      stars,
      description,
      updated,
      address: i < 9 ? street : (i % 96) + 1 + ' ' + street.replace(/^\d+ /, ''),
      lat: String(lat),
      lng: String(lng),
      reviews: reviews + (i % 41),
      views: reviews * 37,
      likes: reviews * 3,
      source: 1 + (i % 4),
      min: kind === 6 ? '0' : '35000',
      max: kind === 6 ? '0' : category === 11 ? '350000' : '95000',
      phone: '024 3' + String(7210000 + i),
      website: 'https://example.org',
      verified: new Date(updated - day).toISOString().slice(0, 10),
      status:
        i === 4 || (i >= 1182 && i < 1226)
          ? 'HIDDEN'
          : i === 7 || (i >= 1226 && i < 1243)
            ? 'DRAFT'
            : i >= 1243
              ? 'ARCHIVED'
              : 'ACTIVE',
      operation:
        i % 18 === 4
          ? 'TEMPORARILY_CLOSED'
          : i % 18 === 7
            ? 'UNKNOWN'
            : i % 60 === 17
              ? 'PERMANENTLY_CLOSED'
              : 'OPERATIONAL',
      photos: [
        { url: '/images/places/' + kind + '.webp', credit: 'GoWhere', uploaded: updated - day },
        ...(i === 0
          ? [
              { url: '/images/places/5.webp', credit: 'GoWhere', uploaded: updated - 2 * day },
              { url: '/images/home/cafe.jpg', credit: 'Mai Anh', uploaded: updated - day, community: true },
            ]
          : []),
      ],
      history: [
        {
          action: 'Cập nhật giờ hoạt động',
          by: 'Quản trị viên',
          time: updated,
          change: 'Thứ bảy · 07:00 – 22:00 → 07:00 – 23:00',
          reason: 'Xác minh với địa điểm',
        },
        { action: 'Thay ảnh bìa', by: 'Quản trị viên', time: updated - day, change: '', reason: 'Ảnh mới từ địa điểm' },
      ],
    }
  })
}

const reasons = [
  ['Sai địa chỉ', 'Số nhà trên biển ở lối vào khác với địa chỉ trên ứng dụng.'],
  ['Sai giờ mở cửa', 'Cuối tuần địa điểm đóng cửa từ 21 giờ.'],
  ['Sai vị trí bản đồ', 'Ghim trên bản đồ nằm bên kia đường so với cổng chính.'],
  ['Sai mức giá', 'Giá thấp nhất đã tăng từ đầu tháng.'],
  ['Hình ảnh không chính xác', 'Ảnh bìa không đúng với không gian hiện tại.'],
  ['Địa điểm không tồn tại', 'Tôi không tìm thấy địa điểm này tại địa chỉ được ghi.'],
  ['Địa điểm trùng lặp', 'Địa điểm đã xuất hiện dưới một tên khác trên bản đồ.'],
  ['Địa điểm đã đóng cửa', 'Cửa hàng đã trả mặt bằng từ tháng trước.'],
]
export const authors = ['Nguyễn Minh Anh', 'Trần Hoàng Nam', 'Lê Thu Hà', 'Vũ Đức Huy', 'Phạm Ngọc Lan']
export function sampleReports(places: Place[]): Report[] {
  return [3, 1, 3, 5, 5, 5, 7, ...Array.from({ length: 19 }, (_, i) => i + 9), 1, 3, 4, 5].map((place, i) => {
    const [reason, detail] = reasons[i % 8]!
    return {
      id: 1042 - i,
      place,
      author: authors[i % 5]!,
      reason: reason!,
      detail: detail!,
      state: i >= 26 ? 2 + (i % 2) : i % 3 === 1 ? 1 : 0,
      submitted: now - (i + 1) * 7200000,
      evidence: i % 2 === 0 ? cover(places[place - 1]!) : undefined,
      note: i >= 26 ? 'Đã đối chiếu với thông tin từ địa điểm.' : '',
    }
  })
}
