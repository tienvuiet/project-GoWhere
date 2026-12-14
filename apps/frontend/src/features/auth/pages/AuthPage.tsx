import { useRef, useState } from 'react'
import type { FormEvent, InputHTMLAttributes } from 'react'
import { Link, Navigate, useLocation, useMatch, useNavigate } from 'react-router'
import { useAppDispatch } from '../../../app/hooks'
import { cacheCurrentUser, useLoginMutation, useRegisterMutation } from '../api/authApi'
import { sessionStarted } from '../authSlice'
import { AuthIcon, FlightPath, ProviderIcon, Wordmark, providers } from './AuthGraphics'
import type { IconName } from './AuthGraphics'
import './auth-page.css'

const content = {
  login: {
    title: 'Chào mừng trở lại!',
    action: 'Đăng nhập',
    description: 'Đăng nhập để tiếp tục hành trình khám phá cùng GoWhere.',
    headline: 'Đi đâu hôm nay?',
    accent: 'Cùng nhau khám phá!',
    intro: 'Khám phá địa điểm thú vị, tạo nhóm với bạn bè và lên kế hoạch cho những chuyến đi đáng nhớ!',
    features: [
      ['group', 'Tạo nhóm', 'cùng bạn bè'],
      ['check', 'Bình chọn', 'địa điểm'],
      ['calendar', 'Lên kế hoạch', 'thật dễ dàng'],
    ],
  },
  register: {
    title: 'Đăng ký tài khoản',
    action: 'Đăng ký',
    description: 'Tạo tài khoản để cùng bạn bè khám phá những địa điểm thú vị.',
    headline: 'Tạo tài khoản GoWhere',
    accent: 'Bắt đầu hành trình khám phá!',
    intro: 'Khám phá địa điểm thú vị, lập kế hoạch cùng bạn bè và tạo nên những trải nghiệm đáng nhớ.',
    features: [
      ['pin', 'Khám phá', 'địa điểm'],
      ['group', 'Lập kế hoạch', 'cùng nhóm'],
      ['vote', 'Cùng nhau', 'bình chọn'],
      ['heart', 'Lưu và chia sẻ', 'trải nghiệm'],
    ],
  },
} as const

type Mode = keyof typeof content
type FieldName = 'name' | 'identifier' | 'password' | 'confirmation' | 'agreement'
type FormErrors = Partial<Record<FieldName, string>>

function authError(cause: unknown, mode: Mode) {
  if (cause && typeof cause === 'object' && 'code' in cause && cause.code === 'PROFILE_REQUEST_FAILED') {
    return 'Đã xác thực nhưng không tải được thông tin tài khoản. Vui lòng thử lại.'
  }
  const action = content[mode].action.toLocaleLowerCase('vi')
  const status = cause && typeof cause === 'object' && 'status' in cause ? cause.status : undefined
  switch (status) {
    case 400: return `Thông tin ${action} chưa hợp lệ. Vui lòng kiểm tra lại.`
    case 401: return 'Email hoặc mật khẩu không đúng.'
    case 403: return 'Không thể xác minh quyền truy cập. Vui lòng thử lại.'
    case 409: return 'Email hoặc tên người dùng đã được sử dụng. Vui lòng kiểm tra và thử lại.'
    case 429: return 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.'
    case 'NETWORK_ERROR':
    case 502:
    case 503:
    case 504: return `Không thể kết nối dịch vụ ${action}. Vui lòng thử lại sau.`
    default: return `Không thể ${action}. Vui lòng thử lại sau.`
  }
}

type FieldProps = {
  name: Exclude<FieldName, 'agreement'>
  label: string
  icon: IconName
  autoComplete: string
  type?: 'email' | 'password' | 'text'
  error?: string
  inputMode?: InputHTMLAttributes<HTMLInputElement>['inputMode']
  onEdit: (name: FieldName) => void
}

function AuthField({ name, label, icon, autoComplete, type = 'text', error, inputMode, onEdit }: FieldProps) {
  const [visible, setVisible] = useState(false)
  const id = `auth-${name}`

  return <div className="auth-field">
    <div className="auth-input">
      <span className="auth-input-icon"><AuthIcon name={icon} /></span>
      <input id={id} name={name} type={visible ? 'text' : type} autoComplete={autoComplete}
        inputMode={inputMode} placeholder=" " required aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined} onChange={() => onEdit(name)} />
      <label htmlFor={id}>{label}</label>
      {type === 'password' && <button className="auth-password-toggle" type="button" aria-controls={id}
        aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${label.toLocaleLowerCase('vi')}`}
        onClick={() => setVisible(!visible)}>
        <AuthIcon name={visible ? 'eyeOff' : 'eye'} />
      </button>}
    </div>
    {error && <p className="auth-field-error" id={`${id}-error`}>{error}</p>}
  </div>
}

function AuthForm({ mode }: { mode: Mode }) {
  const isRegister = mode === 'register'
  const copy = content[mode]
  const [errors, setErrors] = useState<FormErrors>({})
  const { state } = useLocation()
  const [notice, setNotice] = useState(!isRegister && state?.registered ? 'Đăng ký tài khoản thành công!' : '')
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const [register, { isLoading: registering, isSuccess }] = useRegisterMutation()
  const [login, { isLoading: loggingIn }] = useLoginMutation()
  const isLoading = registering || loggingIn
  const [submitError, setSubmitError] = useState('')
  const submitting = useRef(false)

  function editField(name: FieldName) {
    setNotice('')
    setSubmitError('')
    setErrors((current) => ({ ...current, [name]: undefined, ...(name === 'password' && { confirmation: undefined }) }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    setSubmitError('')
    const form = event.currentTarget
    const data = new FormData(form)
    const name = String(data.get('name') ?? '').trim()
    const identifier = String(data.get('identifier') ?? '').trim()
    const password = String(data.get('password') ?? '')
    const confirmation = String(data.get('confirmation') ?? '')
    const next: FormErrors = {}

    if (isRegister && !name) next.name = 'Vui lòng nhập họ và tên.'
    else if (isRegister && name.length > 100) next.name = 'Họ và tên không được vượt quá 100 ký tự.'
    if (!identifier) next.identifier = 'Vui lòng nhập email.'
    else if (identifier.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) next.identifier = 'Vui lòng nhập email hợp lệ.'
    if (!password) next.password = 'Vui lòng nhập mật khẩu.'
    if (isRegister) {
      if (password && password.length < 12) next.password = 'Mật khẩu cần có ít nhất 12 ký tự.'
      else if (new TextEncoder().encode(password).length > 72) next.password = 'Mật khẩu không được vượt quá 72 byte.'
      if (!confirmation) next.confirmation = 'Vui lòng xác nhận mật khẩu.'
      else if (confirmation !== password) next.confirmation = 'Mật khẩu xác nhận chưa khớp.'
      if (!data.has('agreement')) next.agreement = 'Vui lòng xác nhận đồng ý với điều khoản và chính sách.'
    }

    setErrors(next)
    const firstInvalid = Object.keys(next)[0]
    if (firstInvalid) {
      setNotice('')
      requestAnimationFrame(() => (form.elements.namedItem(firstInvalid) as HTMLInputElement | null)?.focus())
      return
    }
    submitting.current = true
    setNotice('')
    let verified = false
    try {
      if (!isRegister) {
        const { token, user, path } = await login({ email: identifier, password }).unwrap()
        verified = true
        // Starting a session resets the API cache, so finish the mutation first.
        dispatch(sessionStarted(token))
        dispatch(cacheCurrentUser(user))
        await navigate(path, { replace: true })
        return
      }
      await register({ email: identifier, displayName: name, username: `user_${crypto.randomUUID()}`, password }).unwrap()
    } catch (cause) {
      setSubmitError(verified
        ? 'Đã xác thực nhưng không thể mở trang tài khoản. Hãy tải lại trang rồi thử lại.'
        : authError(cause, mode))
      submitting.current = false
    }
  }

  if (isRegister && isSuccess) return <Navigate to="/login" replace state={{ registered: true }} />

  return <section className="auth-card" aria-labelledby="auth-title">
    <div className="auth-card-heading">
      <div className="auth-card-brand"><Wordmark /></div>
      <h1 id="auth-title">{copy.title}{!isRegister && <span className="auth-spark" aria-hidden="true"><i /><i /><i /></span>}</h1>
      <p>{copy.description}</p>
    </div>

    <div className="auth-providers" aria-label="Tùy chọn tài khoản" role="group">
      {providers.map((provider) => <button key={provider} type="button"
        onClick={() => setNotice(`${copy.action} bằng ${provider} hiện chưa được kết nối.`)}>
        <ProviderIcon name={provider} />{provider}
      </button>)}
    </div>

    <div className="auth-divider">{isRegister ? 'Hoặc đăng ký bằng email' : 'Hoặc'}</div>

    <form id="auth-form" noValidate onSubmit={submit} tabIndex={-1} aria-busy={isLoading}>
      <div className="auth-fields">
        {isRegister && <AuthField name="name" label="Họ và tên" icon="user" autoComplete="name" error={errors.name} onEdit={editField} />}
        <AuthField name="identifier" label="Email" icon="mail"
          autoComplete={isRegister ? 'email' : 'username'} type="email"
          inputMode="email" error={errors.identifier} onEdit={editField} />
        <AuthField name="password" label="Mật khẩu" icon="lock" type="password"
          autoComplete={isRegister ? 'new-password' : 'current-password'} error={errors.password} onEdit={editField} />
        {isRegister && <AuthField name="confirmation" label="Xác nhận mật khẩu" icon="lock" type="password"
          autoComplete="new-password" error={errors.confirmation} onEdit={editField} />}
      </div>

      {isRegister ? <div className="auth-options auth-agreement">
        <label className="auth-agreement-row">
          <input name="agreement" type="checkbox" required disabled={isLoading} aria-invalid={errors.agreement ? true : undefined}
            aria-describedby={errors.agreement ? 'auth-agreement-error' : undefined} onChange={({ currentTarget }) => {
              editField('agreement')
              if (currentTarget.checked) currentTarget.form?.requestSubmit()
            }} />
          <span>
            Tôi đồng ý với <strong>Điều khoản sử dụng</strong> và <strong>Chính sách bảo mật</strong> của GoWhere.
          </span>
        </label>
        {errors.agreement && <p className="auth-field-error" id="auth-agreement-error">{errors.agreement}</p>}
      </div> : <div className="auth-options auth-login-options">
        <label className="auth-remember"><input name="remember" type="checkbox" />Ghi nhớ đăng nhập</label>
        <button className="auth-text-button" type="button" onClick={() => setNotice('Tính năng đặt lại mật khẩu hiện chưa được kết nối.')}>Quên mật khẩu?</button>
      </div>}

      <button className="auth-submit" type="submit" disabled={isLoading}>{isLoading ? `Đang ${copy.action.toLocaleLowerCase('vi')}…` : copy.action}<AuthIcon name="arrow" /></button>
    </form>

    <div className="auth-notice" role="status">{notice}</div>
    <div className="auth-notice auth-notice--error" role="alert">{submitError}</div>
    <p className="auth-switch">
      {isRegister ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
      <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Đăng nhập ngay' : 'Đăng ký ngay'}</Link>
    </p>
  </section>
}

export function Component() {
  const mode: Mode = useMatch('/register') ? 'register' : 'login'
  const copy = content[mode]

  return <main className={`auth-page auth-page--${mode}`}>
    <title>{`${copy.action} · GoWhere`}</title>
    <meta name="description" content={copy.description} />
    <div className="auth-shell">
      <div className="auth-landscape" aria-hidden="true"><span /><span /><span /><span /></div>
      <a className="auth-skip" href="#auth-form">Đến biểu mẫu {copy.action.toLocaleLowerCase('vi')}</a>
      <header className="auth-header"><Link to="/"><Wordmark /></Link></header>

      <div className="auth-hero" key={`hero-${mode}`}>
        <div className="auth-hero-copy">
          <p className="auth-headline">{copy.headline}<br /><span>{copy.accent}</span></p>
          <p className="auth-intro">{copy.intro}</p>
        </div>
        <FlightPath />
        <img className="auth-art" src="/images/gowhere-auth-travel.webp" width="1248" height="696"
          srcSet="/images/gowhere-auth-travel-small.webp 624w, /images/gowhere-auth-travel.webp 1248w"
          sizes="(max-width: 860px) min(51vw, 285px), min(56vw, 780px)"
          alt="Bốn người bạn cùng xem điện thoại, bên những tấm ảnh du lịch" fetchPriority="high" />
        <ul className="auth-features">
          {copy.features.map(([icon, lineOne, lineTwo]) => <li key={icon}>
            <span className="auth-feature-icon"><AuthIcon name={icon} /></span>
            <span>{lineOne}<br />{lineTwo}</span>
          </li>)}
        </ul>
      </div>

      <AuthForm key={mode} mode={mode} />
    </div>
  </main>
}
