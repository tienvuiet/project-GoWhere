import { Client, ReconnectionTimeMode } from '@stomp/stompjs'
import type { IMessage, StompSubscription } from '@stomp/stompjs'

type Handler = (message: IMessage) => void

export class StompService {
  private token: string | null = null
  private transition = Promise.resolve()
  private readonly handlers = new Map<string, Set<Handler>>()
  private readonly subscriptions = new Map<string, StompSubscription>()
  private readonly client: Client

  constructor(brokerURL: string, onConnected: () => void) {
    this.client = new Client({
      brokerURL,
      heartbeatIncoming: 10_000,
      heartbeatOutgoing: 10_000,
      reconnectDelay: 2_000,
      maxReconnectDelay: 30_000,
      reconnectTimeMode: ReconnectionTimeMode.EXPONENTIAL,
      connectionTimeout: 8_000,
      onConnect: () => {
        this.subscriptions.clear()
        this.handlers.forEach((_handlers, destination) => this.attach(destination))
        onConnected()
      },
      onWebSocketClose: () => this.subscriptions.clear(),
    })
  }

  setToken(token: string | null): Promise<void> {
    if (token === this.token) return this.transition
    this.token = token
    this.transition = this.transition.catch(() => undefined).then(async () => {
      await this.client.deactivate({ force: true })
      this.subscriptions.clear()
      if (!token || token !== this.token) return
      this.client.connectHeaders = { Authorization: 'Bearer ' + token }
      this.client.activate()
    })
    return this.transition
  }

  subscribe(destination: string, handler: Handler): () => void {
    const handlers = this.handlers.get(destination) ?? new Set<Handler>()
    const registration: Handler = (message) => handler(message)
    handlers.add(registration)
    this.handlers.set(destination, handlers)
    this.attach(destination)
    return () => {
      handlers.delete(registration)
      if (handlers.size > 0 || this.handlers.get(destination) !== handlers) return
      this.handlers.delete(destination)
      this.subscriptions.get(destination)?.unsubscribe()
      this.subscriptions.delete(destination)
    }
  }

  private attach(destination: string) {
    if (!this.client.connected || this.subscriptions.has(destination)) return
    const subscription = this.client.subscribe(destination, (message) => {
      this.handlers.get(destination)?.forEach((handler) => handler(message))
    })
    this.subscriptions.set(destination, subscription)
  }
}
