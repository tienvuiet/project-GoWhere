import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterAll, afterEach, beforeAll, expect, test } from 'vitest'
import { RequireAuth } from '../../../app/router/RequireAuth'
import { createAppStore } from '../../../app/store'
import { baseApi } from '../../../services/api/baseApi'
import { Component as HomePage } from '../../home/HomePage'
import { sessionStarted } from '../authSlice'
import { cacheCurrentUser } from '../api/authApi'
import type { CurrentUser } from '../types/session'
import { Component as AccountPage } from './AccountPage'

const server = setupServer()
const user: CurrentUser = {
  subject: 'user-1', roles: ['USER'], displayName: 'Hải An', email: 'an@example.test', username: 'haian',
}
let store: ReturnType<typeof createAppStore>

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  cleanup()
  store.dispatch(baseApi.util.resetApiState())
  server.resetHandlers()
  localStorage.clear()
})
afterAll(() => server.close())

function renderApp(profile?: CurrentUser, path = '/') {
  store = createAppStore()
  if (profile) {
    store.dispatch(sessionStarted('test-token'))
    store.dispatch(cacheCurrentUser(profile))
  }
  render(<Provider store={store}>
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route element={<RequireAuth roles={['USER']} />}>
          <Route path="/account" element={<AccountPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  </Provider>)
}

const menu = () => screen.getByRole('button', { name: 'Menu tài khoản' })

test('shows guest links until sign-in', () => {
  renderApp()
  expect(screen.getByRole('link', { name: 'Đăng nhập' })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Đăng ký' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Menu tài khoản' })).toBeNull()
})

test('opens the signed-in profile from the avatar and ends the server and browser sessions', async () => {
  let logoutHeaders: Headers | undefined
  server.use(http.post('*/api/v1/auth/logout', ({ request }) => {
    logoutHeaders = request.headers
    return new HttpResponse(null, { status: 204 })
  }))
  renderApp(user)
  expect(screen.queryByRole('link', { name: 'Tài khoản' })).toBeNull()
  fireEvent.click(menu())
  expect(screen.getByText('an@example.test')).toBeTruthy()
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByText('Đăng xuất')).toBeNull()
  fireEvent.click(menu())
  fireEvent.click(screen.getByRole('link', { name: 'Thông tin cá nhân' }))
  expect(screen.getByRole('heading', { name: user.displayName })).toBeTruthy()
  expect(screen.getByText('Tham gia từ 10/12/2025')).toBeTruthy()
  fireEvent.click(menu())
  fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }))
  expect(await screen.findByRole('link', { name: 'Đăng nhập' })).toBeTruthy()
  expect(logoutHeaders?.get('Authorization')).toBe('Bearer test-token')
  expect(logoutHeaders?.get('X-GoWhere-CSRF')).toBe('1')
  expect(store.getState().auth.accessToken).toBeNull()
})

test('retries logout once with the refresh cookie when the bearer has expired', async () => {
  const attempts: (string | null)[][] = []
  server.use(http.post('*/api/v1/auth/logout', ({ request }) => {
    attempts.push([request.headers.get('Authorization'), request.headers.get('X-GoWhere-CSRF'),
      request.credentials, store.getState().auth.accessToken])
    return new HttpResponse(null, { status: attempts.length === 1 ? 401 : 204 })
  }))
  renderApp(user, '/account')
  fireEvent.click(menu())
  fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }))
  expect(await screen.findByRole('link', { name: 'Đăng nhập' })).toBeTruthy()
  expect(attempts).toEqual([
    ['Bearer test-token', '1', 'include', 'test-token'],
    [null, '1', 'include', 'test-token'],
  ])
  expect(store.getState().auth.accessToken).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
})

test('clears local access and shows the guest home page without an alert when logout fails', async () => {
  server.use(http.post('*/api/v1/auth/logout', () => new HttpResponse(null, { status: 503 })))
  renderApp(user)
  fireEvent.click(menu())
  fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }))
  expect(await screen.findByRole('link', { name: 'Đăng nhập' })).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(store.getState().auth.accessToken).toBeNull()
  expect(screen.queryByText('an@example.test')).toBeNull()
})

test('uses available profile fields before demo values and shares favorites with the home page', () => {
  renderApp({ ...user, displayName: ' ', bio: 'Đi dọc miền Trung', location: 'Huế',
    createdAt: '2026-10-01T20:00:00Z', avatarUrl: '/test.jpg' })
  fireEvent.click(screen.getByRole('button', { name: 'Yêu thích The Haven Coffee' }))
  fireEvent.click(menu())
  fireEvent.click(screen.getByText('Thông tin cá nhân'))
  expect(screen.getByRole('heading', { name: user.username })).toBeTruthy()
  expect(screen.getByText('Tham gia từ 02/10/2026')).toBeTruthy()
  expect(screen.getAllByText('Đi dọc miền Trung')).toHaveLength(2)
  expect(screen.getAllByText('Huế')).toHaveLength(2)
  expect(menu().querySelector('img')?.getAttribute('src')).toBe('/test.jpg')
  const tabs = within(screen.getByRole('group', { name: 'Nội dung hồ sơ' }))
  fireEvent.click(tabs.getByText('Yêu thích'))
  expect(screen.getByText('The Haven Coffee')).toBeTruthy()
  expect(screen.queryByText('Lẩu Bò Ba Toa')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Yêu thích The Haven Coffee' }))
  expect(screen.getByText('Bạn chưa yêu thích địa điểm nào.')).toBeTruthy()
})
