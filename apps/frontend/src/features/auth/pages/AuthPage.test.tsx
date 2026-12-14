import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'
import { createAppStore, startSessionLifecycle, store as appStore } from '../../../app/store'
import { sessionEnded } from '../authSlice'
import { RequireAuth } from '../../../app/router/RequireAuth'
import { Component as AuthPage } from './AuthPage'

vi.mock('../../../services/websocket/realtimeEvents', () => ({
  createRealtime: () => ({ setToken: vi.fn() }),
}))

const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())

function renderAuth(path: string, store = createAppStore()) {
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage />} />
          <Route path="/" element={<h1>Trang chủ</h1>} />
          <Route element={<RequireAuth roles={['ADMIN']} />}>
            <Route path="/admin" element={<h1>Quản trị</h1>} />
          </Route>
          <Route element={<RequireAuth roles={['MODERATOR', 'ADMIN']} />}>
            <Route path="/moderator" element={<h1>Kiểm duyệt</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
  return store
}

const password = 'a-strong-test-password!'

function submitLogin() {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.test' } })
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }))
}

test.each([
  { roles: ['USER'], heading: 'Trang chủ' },
  { roles: ['USER', 'MODERATOR'], heading: 'Kiểm duyệt' },
  { roles: ['USER', 'MODERATOR', 'ADMIN'], heading: 'Quản trị' },
])('redirects to $heading based on verified roles', async ({ roles, heading }) => {
  server.use(
    http.post('*/api/v1/auth/login', async ({ request }) => {
      expect(request.headers.get('X-GoWhere-CSRF')).toBe('1')
      expect(await request.json()).toEqual({ email: 'an@example.test', password })
      return HttpResponse.json({ data: { accessToken: 'test-token' } })
    }),
    http.get('*/api/v1/auth/me', ({ request }) => {
      expect(request.headers.get('authorization')).toBe('Bearer test-token')
      return HttpResponse.json({ data: { subject: 'an', roles } })
    }),
  )
  const stop = startSessionLifecycle()
  try {
    renderAuth('/login', appStore)
    submitLogin()
    expect(await screen.findByRole('heading', { name: heading })).toBeTruthy()
    expect(appStore.getState().auth.accessToken).toBe('test-token')
  } finally {
    cleanup()
    appStore.dispatch(sessionEnded())
    stop()
  }
})

test('distinguishes a rejected profile from an incorrect password', async () => {
  server.use(
    http.post('*/api/v1/auth/login', () => HttpResponse.json({ data: { accessToken: 'test-token' } })),
    http.get('*/api/v1/auth/me', () => HttpResponse.json({}, { status: 401 })),
  )
  const store = renderAuth('/login')
  submitLogin()
  expect(await screen.findByText(/Đã xác thực nhưng không tải được thông tin tài khoản/)).toBeTruthy()
  expect(store.getState().auth.accessToken).toBeNull()
})

test('does not start a session on bad credentials or unknown roles', async () => {
  server.use(
    http.post('*/api/v1/auth/login', () => HttpResponse.json({}, { status: 401 }), { once: true }),
    http.post('*/api/v1/auth/login', () => HttpResponse.json({ data: { accessToken: 'test-token' } })),
    http.get('*/api/v1/auth/me', () => HttpResponse.json({ data: { subject: 'an', roles: ['UNKNOWN'] } })),
  )
  const store = renderAuth('/login')
  submitLogin()
  expect(await screen.findByText('Email hoặc mật khẩu không đúng.')).toBeTruthy()
  expect(store.getState().auth.accessToken).toBeNull()
  submitLogin()
  expect(await screen.findByText(/Không thể xác minh quyền truy cập/)).toBeTruthy()
  expect(store.getState().auth.accessToken).toBeNull()
})

function fillRegistration(confirmation = password) {
  fireEvent.change(screen.getByLabelText('Họ và tên'), { target: { value: ' Nguyễn Thị An ' } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.test' } })
  fireEvent.change(screen.getByLabelText('Mật khẩu', { exact: true }), { target: { value: password } })
  fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu', { exact: true }), { target: { value: confirmation } })
}

test('shows one illustration when switching repeatedly between login and registration', () => {
  renderAuth('/login')

  for (let attempt = 0; attempt < 3; attempt++) {
    fireEvent.click(screen.getByRole('link', { name: 'Đăng ký ngay' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Đăng ký tài khoản')
    expect(screen.getAllByRole('img', { name: /Bốn người bạn/ })).toHaveLength(1)

    fireEvent.click(screen.getByRole('link', { name: 'Đăng nhập ngay' }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Chào mừng trở lại!')
    expect(screen.getAllByRole('img', { name: /Bốn người bạn/ })).toHaveLength(1)
  }
})

test('registers on agreement and redirects to login with a success notice', async () => {
  const sent = vi.fn()
  server.use(http.post('*/api/v1/auth/register', async ({ request }) => {
    sent(request.headers.get('X-GoWhere-CSRF'), request.headers.get('Authorization'), await request.json())
    return HttpResponse.json({ data: { subject: 'new-user', roles: ['USER'] } }, { status: 201 })
  }))
  renderAuth('/register')
  fillRegistration()
  fireEvent.click(screen.getByText('Điều khoản sử dụng'))

  expect(await screen.findByText('Đăng ký tài khoản thành công!')).toBeTruthy()
  expect(sent).toHaveBeenCalledExactlyOnceWith('1', null, {
    email: 'an@example.test', displayName: 'Nguyễn Thị An', password,
    username: expect.stringMatching(/^user_[a-f0-9-]{36}$/),
  })
  expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeTruthy()
  expect(screen.queryByLabelText('Xác nhận mật khẩu')).toBeNull()
})

test('does not submit without consent or with a mismatched password', () => {
  const fetchRequest = vi.fn()
  server.use(http.post('*/api/v1/auth/register', () => {
    fetchRequest()
    return HttpResponse.json({}, { status: 201 })
  }))
  renderAuth('/register')
  fillRegistration()
  fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))
  expect(screen.getByText(/Vui lòng xác nhận đồng ý/)).toBeTruthy()

  fillRegistration('different-password')
  fireEvent.click(screen.getByRole('checkbox'))
  expect(screen.getByText('Mật khẩu xác nhận chưa khớp.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Đang đăng ký…' })).toBeNull()
  expect(fetchRequest).not.toHaveBeenCalled()
})

test('shows a duplicate-account error and allows retry with the button', async () => {
  const sent = vi.fn()
    .mockReturnValueOnce(HttpResponse.json({ error: { code: 'ACCOUNT_ALREADY_EXISTS' } }, { status: 409 }))
    .mockReturnValueOnce(HttpResponse.json({ data: { subject: 'new-user', roles: ['USER'] } }, { status: 201 }))
  server.use(http.post('*/api/v1/auth/register', sent))
  renderAuth('/register')
  fillRegistration()
  fireEvent.click(screen.getByRole('checkbox'))
  expect(await screen.findByText(/Email hoặc tên người dùng đã được sử dụng/)).toBeTruthy()
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Đăng ký tài khoản')

  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'other@example.test' } })
  fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }))
  await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Đăng ký tài khoản thành công!'))
  expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeTruthy()
  expect(sent).toHaveBeenCalledTimes(2)
})
