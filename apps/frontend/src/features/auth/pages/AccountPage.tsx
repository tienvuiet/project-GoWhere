import { useEffect, useState } from 'react'
import { useCurrentUserQuery } from '../api/authApi'
import type { CurrentUser } from '../types/session'
import { Foliage, Flourish, HomeIcon } from '../../home/HomeGraphics'
import { accountName, HomeDialog, HomeHeader, UserAvatar } from '../../home/HomeHeader'
import { useFavorites } from '../../home/Favorites'
import { categories } from '../../home/homeData'
import { ProfileActivity, ProfileStats } from './ProfileActivity'
import type { ProfileTab } from './ProfileActivity'
import './account-page.css'

function joinedDate(value?: string) {
  if (!value || Number.isNaN(Date.parse(value))) return '10/12/2025'
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric',
  }).format(new Date(value))
}

function Profile({ user }: { user: CurrentUser }) {
  const name = accountName(user)
  const joined = joinedDate(user.createdAt)
  const [tab, setTab] = useState<ProfileTab>('overview')
  const [dialog, setDialog] = useState<'edit' | 'privacy' | 'share'>()
  const [profile, setProfile] = useState({
    bio: user.bio?.trim() || 'Thích khám phá quán cà phê, ẩm thực và những góc nhỏ thú vị.',
    location: user.location?.trim() || 'Hà Nội',
    showLocation: true,
    showJoined: true,
  })
  const [photo, setPhoto] = useState<File>()
  const [avatar, setAvatar] = useState(user.avatarUrl)
  const [copyStatus, setCopyStatus] = useState('')
  const { favorites, toggleFavorite } = useFavorites()
  const summary = [name, profile.bio, profile.showLocation && profile.location,
    profile.showJoined && `Tham gia GoWhere từ ${joined}`].filter(Boolean).join('\n')

  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    setAvatar(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  return <div className="home-page profile-page">
    <HomeHeader avatar={avatar} />
    <main>
      <div className="profile-cover" />
      <div className="home-wrap">
        <section className="profile-identity" aria-label="Thông tin cá nhân">
          <div className="profile-avatar">
            <UserAvatar src={avatar} />
            <button aria-label="Đổi ảnh đại diện" onClick={() => setDialog('edit')}><HomeIcon name="camera" /></button>
          </div>
          <div className="profile-about">
            <h1>{name}<Flourish /></h1>
            <p>{profile.bio}</p>
            <div className="profile-metadata">
              {profile.showLocation && <span><HomeIcon name="pin" />{profile.location}</span>}
              {profile.showJoined && <span><HomeIcon name="calendar" />Tham gia từ {joined}</span>}
            </div>
          </div>
          <ProfileStats onSelect={setTab} favorites={favorites} />
          <div className="profile-actions">
            <button className="home-button home-button-primary" onClick={() => setDialog('edit')}><HomeIcon name="pencil" />Chỉnh sửa hồ sơ</button>
            <button className="home-button home-button-light" aria-label="Chia sẻ hồ sơ"
              onClick={() => { setCopyStatus(''); setDialog('share') }}><HomeIcon name="share" /></button>
          </div>
        </section>

        <div className="profile-layout">
          <ProfileActivity tab={tab} onSelect={setTab} favorites={favorites} toggleFavorite={toggleFavorite} />
          <aside className="profile-sidebar">
            <section className="home-card">
              <div className="profile-heading">
                <h2>Giới thiệu<Flourish /></h2>
                <button className="home-icon-button" aria-label="Chỉnh sửa giới thiệu" onClick={() => setDialog('edit')}><HomeIcon name="pencil" /></button>
              </div>
              <p className="profile-bio">{profile.bio}</p>
              {profile.showLocation && <p className="profile-field"><HomeIcon name="pin" /><span>Khu vực hoạt động: <strong>{profile.location}</strong></span></p>}
              {profile.showJoined && <p className="profile-field"><HomeIcon name="calendar" /><span>Tham gia GoWhere: <strong>{joined}</strong></span></p>}
            </section>
            <section className="home-card">
              <div className="profile-heading"><h2>Sở thích khám phá<Flourish /></h2></div>
              <div className="profile-interests">
                {categories.slice(0, 4).map(({ icon, name }) => <span key={icon}><HomeIcon name={icon} />{name}</span>)}
              </div>
            </section>
            <section className="home-card profile-privacy">
              <span><HomeIcon name="lock" /></span>
              <div><h3>Quyền riêng tư &amp; hiển thị</h3>
                <p>Bạn kiểm soát những thông tin nào được hiển thị khi chia sẻ hồ sơ của mình.</p>
                <button className="home-text-button" onClick={() => setDialog('privacy')}>Quản lý hiển thị hồ sơ <HomeIcon name="arrow" /></button>
              </div>
            </section>
          </aside>
        </div>
      </div>
      <Foliage />
    </main>

    {dialog === 'edit' && <HomeDialog title="Chỉnh sửa hồ sơ" onClose={() => setDialog(undefined)}>
      <form className="home-plan-form profile-form" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const image = form.get('avatar')
        if (image instanceof File && image.size) setPhoto(image)
        setProfile({ ...profile, bio: String(form.get('bio')).trim() || profile.bio,
          location: String(form.get('location')).trim() || profile.location })
        setDialog(undefined)
      }}>
        <div><strong>{name}</strong>{user.username && <div>@{user.username}</div>}{user.email && <div>{user.email}</div>}</div>
        <label>Ảnh đại diện<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" /></label>
        <label>Giới thiệu<textarea name="bio" defaultValue={profile.bio} rows={3} maxLength={160} required /></label>
        <label>Khu vực hoạt động<input name="location" defaultValue={profile.location} maxLength={50} required /></label>
        <small>Thay đổi demo chỉ áp dụng đến khi bạn rời trang hồ sơ.</small>
        <button type="submit" className="home-button home-button-primary">Áp dụng</button>
      </form>
    </HomeDialog>}
    {dialog === 'privacy' && <HomeDialog title="Quản lý hiển thị hồ sơ" onClose={() => setDialog(undefined)}>
      <form className="home-plan-form" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        setProfile({ ...profile, showLocation: form.has('location'), showJoined: form.has('joined') })
        setDialog(undefined)
      }}>
        <fieldset>
          <legend>Hiển thị trên trang và trong nội dung chia sẻ</legend>
          <label><input type="checkbox" name="location" defaultChecked={profile.showLocation} />Khu vực hoạt động</label>
          <label><input type="checkbox" name="joined" defaultChecked={profile.showJoined} />Ngày tham gia</label>
        </fieldset>
        <small>Tùy chọn demo được đặt lại khi rời trang hồ sơ.</small>
        <button type="submit" className="home-button home-button-primary">Áp dụng</button>
      </form>
    </HomeDialog>}
    {dialog === 'share' && <HomeDialog title="Chia sẻ hồ sơ" onClose={() => setDialog(undefined)}>
      <p className="profile-bio">{summary}</p>
      <button className="home-text-button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(summary)
          setCopyStatus('Đã sao chép')
        } catch { setCopyStatus('Vui lòng chọn và sao chép nội dung bên trên.') }
      }}>Sao chép thông tin</button>
      <p role="status">{copyStatus}</p>
    </HomeDialog>}
  </div>
}

export function Component() {
  const { data: user } = useCurrentUserQuery()
  return user && <Profile key={user.subject} user={user} />
}
