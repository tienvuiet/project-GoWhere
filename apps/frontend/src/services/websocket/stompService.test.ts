import { expect, test, vi } from 'vitest'
import type { StompConfig } from '@stomp/stompjs'
import { StompService } from './stompService'

const controls = vi.hoisted(() => ({
  config: undefined as StompConfig | undefined,
  activate: vi.fn(),
  deactivate: vi.fn().mockResolvedValue(undefined),
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
  connected: false,
}))

vi.mock('@stomp/stompjs', () => ({
  ReconnectionTimeMode: { EXPONENTIAL: 1 },
  Client: class {
    constructor(config: StompConfig) { controls.config = config }
    activate = controls.activate
    deactivate = controls.deactivate
    subscribe = controls.subscribe.mockReturnValue({ unsubscribe: controls.unsubscribe })
    get connected() { return controls.connected }
  },
}))

test('resubscribes on reconnect, removes the final handler, and stops on logout', async () => {
  const onConnected = vi.fn()
  const service = new StompService('ws://localhost/ws', onConnected)
  const stopFirst = service.subscribe('/user/queue/events', vi.fn())
  const stopSecond = service.subscribe('/user/queue/events', vi.fn())
  await service.setToken('test-token')
  expect(controls.activate).toHaveBeenCalledTimes(1)
  controls.connected = true
  controls.config?.onConnect?.({} as never)
  expect(controls.subscribe).toHaveBeenCalledTimes(1)
  controls.config?.onWebSocketClose?.({} as CloseEvent)
  controls.config?.onConnect?.({} as never)
  expect(controls.subscribe).toHaveBeenCalledTimes(2)
  expect(onConnected).toHaveBeenCalledTimes(2)
  stopFirst()
  expect(controls.unsubscribe).not.toHaveBeenCalled()
  stopSecond()
  expect(controls.unsubscribe).toHaveBeenCalledTimes(1)
  await service.setToken(null)
  expect(controls.deactivate).toHaveBeenCalledTimes(2)
})
