import { afterAll, afterEach, beforeAll, expect, test } from 'vitest'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { createAppStore } from '../../app/store'
import { statusApi } from './statusApi'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

test('stores the normalized status and sends the probe without a bearer token', async () => {
  server.use(http.get('*/api/v1/status', ({ request }) => {
    expect(request.headers.has('authorization')).toBe(false)
    return HttpResponse.json({ data: { status: 'UP' } })
  }))
  const store = createAppStore()
  const request = store.dispatch(statusApi.endpoints.status.initiate())
  try {
    await expect(request.unwrap()).resolves.toEqual({ status: 'UP' })
    expect(statusApi.endpoints.status.select()(store.getState()).data).toEqual({ status: 'UP' })
  } finally {
    request.unsubscribe()
    store.dispatch(statusApi.util.resetApiState())
  }
})
