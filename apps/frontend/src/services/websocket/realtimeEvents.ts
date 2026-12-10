import { baseApi } from '../api/baseApi'
import { StompService } from './stompService'
import type { store } from '../../app/store'

const eventTags = {
  'group.changed': 'Group',
  'vote.changed': 'Vote',
  'plan.changed': 'Plan',
  'notification.changed': 'Notification',
} as const

export function createRealtime(url: string, dispatch: typeof store.dispatch) {
  const realtime = new StompService(url, () => {
    dispatch(baseApi.util.invalidateTags([...new Set(Object.values(eventTags))]))
  })
  realtime.subscribe('/user/queue/events', (message) => {
    try {
      const event: unknown = JSON.parse(message.body)
      if (typeof event !== 'object' || event === null || !('type' in event) || !('id' in event)) return
      if (typeof event.type !== 'string' || typeof event.id !== 'string') return
      if (!Object.hasOwn(eventTags, event.type)) return
      const type = eventTags[event.type as keyof typeof eventTags]
      dispatch(baseApi.util.invalidateTags([{ type, id: event.id }]))
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
  })
  return realtime
}
