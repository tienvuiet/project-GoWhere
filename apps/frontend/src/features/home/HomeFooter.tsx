import { HomeBrand, HomeIcon, Foliage } from './HomeGraphics'
import type { HomeIconName } from './HomeGraphics'

export const footerInfo = {
  privacy: { title: 'Chính sách bảo mật', description: 'Các mục yêu thích trên trang demo được lưu trong trình duyệt của bạn.' },
  terms: { title: 'Điều khoản sử dụng', description: 'Địa điểm, giá tham khảo và đánh giá trên trang này là nội dung minh họa.' },
  help: { title: 'Hỗ trợ', description: 'Bạn có thể liên hệ GoWhere qua email hello@gowhere.vn hoặc số 1900 6868.' },
  social: { title: 'GoWhere trên mạng xã hội', description: 'Các kênh mạng xã hội của GoWhere đang được cập nhật.' },
} as const

type FooterLink = { label: string; icon: HomeIconName; href: string }

const footerGroups: { title: string; links: FooterLink[] }[] = [
  { title: 'Khám phá', links: [
    { label: 'Địa điểm', icon: 'pin', href: '#kham-pha' },
    { label: 'Danh mục', icon: 'grid', href: '#danh-muc' },
    { label: 'Xu hướng', icon: 'star', href: '#kham-pha' },
  ] },
  { title: 'Kế hoạch', links: [
    { label: 'Tạo kế hoạch', icon: 'calendar', href: '#ke-hoach' },
    { label: 'Nhóm của tôi', icon: 'users', href: '#ke-hoach' },
  ] },
  { title: 'Cộng đồng', links: [
    { label: 'Bài viết nổi bật', icon: 'users', href: '#cong-dong' },
    { label: 'Chia sẻ trải nghiệm', icon: 'pencil', href: '#cong-dong' },
    { label: 'Gợi ý từ cộng đồng', icon: 'photo', href: '#cong-dong' },
  ] },
]

const socials = [
  { label: 'Facebook', icon: 'facebook' }, { label: 'Instagram', icon: 'instagram' },
  { label: 'TikTok', icon: 'tiktok' }, { label: 'YouTube', icon: 'youtube' },
] as const

export function HomeFooter({ onSaved, onInfo }: {
  onSaved: () => void
  onInfo: (info: keyof typeof footerInfo) => void
}) {
  return <footer className="home-footer">
    <Foliage />
    <div className="home-wrap">
      <div className="home-footer-grid">
        <div className="home-footer-brand">
          <a href="#trang-chu" aria-label="GoWhere – Trang chủ"><HomeBrand /></a>
          <p>Nền tảng khám phá địa điểm, kết nối bạn bè và cùng nhau lập kế hoạch trải nghiệm dễ dàng hơn.</p>
        </div>
        {footerGroups.map(({ title, links }) => <div key={title}>
          <h3>{title}</h3>
          {links.map(({ label, icon, href }) => <a key={label} href={href}><HomeIcon name={icon} />{label}</a>)}
          {title === 'Kế hoạch' && <button type="button" onClick={onSaved}><HomeIcon name="bookmark" />Đã lưu</button>}
        </div>)}
        <div>
          <h3>Liên hệ</h3>
          <a href="mailto:hello@gowhere.vn"><HomeIcon name="mail" />hello@gowhere.vn</a>
          <a href="tel:19006888"><HomeIcon name="phone" />1900 6868</a>
          <div className="home-socials">
            {socials.map(({ label, icon }) => <button key={icon} type="button" onClick={() => onInfo('social')} aria-label={label}><HomeIcon name={icon} /></button>)}
          </div>
        </div>
      </div>
      <div className="home-footer-bottom">
        <span>© 2026 GoWhere. Tất cả quyền được bảo lưu.</span>
        <div>
          <button type="button" onClick={() => onInfo('privacy')}>{footerInfo.privacy.title}</button>
          <button type="button" onClick={() => onInfo('terms')}>{footerInfo.terms.title}</button>
          <button type="button" onClick={() => onInfo('help')}>{footerInfo.help.title}</button>
        </div>
      </div>
    </div>
  </footer>
}
