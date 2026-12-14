import type { AdminIconName } from './AdminIcon'

export type Period = 7 | 14 | 30
export type Category = 'review' | 'photo' | 'place'

export const categories = {
  review: { label: 'Đánh giá', type: 'Đánh giá địa điểm', count: 18, icon: 'star', tone: 'orange' },
  photo: { label: 'Hình ảnh', type: 'Hình ảnh địa điểm', count: 15, icon: 'photo', tone: 'green' },
  place: { label: 'Địa điểm', type: 'Báo cáo địa điểm', count: 9, icon: 'flag', tone: 'coral' },
} as const

export const categoryKeys: Category[] = ['review', 'photo', 'place']
export const totalReports = categoryKeys.reduce((total, category) => total + categories[category].count, 0)

export interface Report {
  id: number
  category: Category
  name: string
  reason: string
  detail: string
  date: string
  time: string
}

export const reports: Report[] = [
  { id: 1, category: 'review', name: 'Cà phê Góc Phố', reason: 'Nội dung không phù hợp', detail: 'Ngôn từ phản cảm', date: '11/12/2026', time: '10:24' },
  { id: 2, category: 'photo', name: 'Hồ Gươm', reason: 'Hình ảnh chứa nội dung nhạy cảm', detail: '', date: '11/12/2026', time: '09:16' },
  { id: 3, category: 'place', name: 'Quán Nướng 88', reason: 'Thông tin sai lệch', detail: 'Giờ hoạt động, địa chỉ', date: '10/12/2026', time: '21:47' },
]

export type Tone = 'blue' | 'teal' | 'coral' | 'violet' | 'orange' | 'green' | 'sky'

export const metrics: { id: string; title: string; value: number; icon: AdminIconName; accent: AdminIconName; tone: Tone }[] = [
  { id: 'admin-users', title: 'Tài khoản đã xác thực', value: 128430, icon: 'group', accent: 'verified', tone: 'blue' },
  { id: 'admin-places', title: 'Địa điểm đang hoạt động', value: 3268, icon: 'marker', accent: 'store', tone: 'teal' },
  { id: 'admin-reports-count', title: 'Báo cáo công\u00a0khai chờ\u00a0xử\u00a0lý', value: totalReports, icon: 'alert', accent: 'log', tone: 'coral' },
  { id: 'admin-privacy-count', title: 'Yêu cầu quyền riêng tư', value: 18, icon: 'lock', accent: 'shield', tone: 'violet' },
  { id: 'admin-groups', title: 'Kế hoạch\u00a0nhóm hoàn\u00a0tất', value: 2745, icon: 'calendar', accent: 'calendar', tone: 'orange' },
]

export const periodSamples = {
  7: {
    dates: ['05/12', '06/12', '07/12', '08/12', '09/12', '10/12', '11/12'],
    accounts: [101540, 106370, 111850, 116500, 120790, 125660, 128430],
    reviewed: [136, 132, 166, 173, 188, 197, 214],
    received: [186, 201, 214, 220, 235, 241, 260],
    changes: ['+12,4%', '+8,1%', '+5', '−28,0%', '+15,6%'],
    accountMin: 90000,
  },
  14: {
    dates: ['28/11', '30/11', '02/12', '04/12', '06/12', '09/12', '11/12'],
    accounts: [92100, 95780, 97500, 100220, 106370, 120790, 128430],
    reviewed: [110, 124, 130, 135, 132, 188, 214],
    received: [155, 167, 172, 181, 201, 235, 260],
    changes: ['+19,8%', '+11,2%', '+8', '−32,0%', '+21,5%'],
    accountMin: 90000,
  },
  30: {
    dates: ['12/11', '17/11', '22/11', '27/11', '02/12', '07/12', '11/12'],
    accounts: [78020, 81500, 86720, 91380, 97500, 111850, 128430],
    reviewed: [75, 80, 94, 104, 130, 166, 214],
    received: [111, 126, 137, 148, 172, 214, 260],
    changes: ['+32,6%', '+18,5%', '+12', '−35,0%', '+28,3%'],
    accountMin: 70000,
  },
} satisfies Record<Period, { dates: string[]; accounts: number[]; reviewed: number[]; received: number[]; changes: string[]; accountMin: number }>

export interface Activity {
  id: string
  title: string
  time: string
  icon: AdminIconName
  tone: Tone
}

export const initialActivities: Activity[] = [
  { id: 'place', title: 'Admin đã cập nhật thông tin địa điểm “Bảo tàng Mỹ thuật”', time: '11/12/2026 09:58', icon: 'pencil', tone: 'green' },
  { id: 'review', title: 'Moderator đã ẩn đánh giá công khai về “Cà phê Góc Phố” (vi phạm tiêu chuẩn cộng đồng)', time: '10/12/2026 20:37', icon: 'group', tone: 'violet' },
  { id: 'report', title: 'Moderator đã tiếp nhận báo cáo địa điểm “Quán Nướng 88”', time: '10/12/2026 19:24', icon: 'flag', tone: 'orange' },
]

export const formatNumber = new Intl.NumberFormat('vi-VN')
