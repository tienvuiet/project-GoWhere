import { cleanup, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, test } from 'vitest'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { sessionStarted } from '../../features/auth'
import { baseApi } from '../../services/api/baseApi'
import { createAppStore } from '../store'
import { RequireAuth } from './RequireAuth'

const server = setupServer()
let store: ReturnType<typeof createAppStore>

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => {
  cleanup()
  store?.dispatch(baseApi.util.resetApiState())
  server.resetHandlers()
})
afterAll(() => server.close())

function renderGuard(token?: string) {
  store = createAppStore()
  if (token) store.dispatch(sessionStarted(token))
  render(
    <Provider store={store}>
      <MemoryRouter>
        <Routes>
          <Route element={<RequireAuth roles={['ADMIN']} />}>
            <Route index element={<h1>Quản trị</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

test('requires a session before rendering a protected route', () => {
  renderGuard()
  expect(screen.getByRole('heading', { name: 'Cần đăng nhập' })).toBeTruthy()
})

test('denies an authenticated user without the required role', async () => {
  server.use(http.get('*/api/v1/auth/me', ({ request }) => {
    expect(request.headers.get('authorization')).toBe('Bearer test-token')
    return HttpResponse.json({ data: { subject: 'user-1', roles: ['USER'] } })
  }))
  renderGuard('test-token')
  expect(await screen.findByRole('heading', { name: 'Không có quyền truy cập' })).toBeTruthy()
})

test('renders the protected route for the required role', async () => {
  server.use(http.get('*/api/v1/auth/me', () =>
    HttpResponse.json({ data: { subject: 'user-1', roles: ['ADMIN'] } }),
  ))
  renderGuard('test-token')
  expect(await screen.findByRole('heading', { name: 'Quản trị' })).toBeTruthy()
})
