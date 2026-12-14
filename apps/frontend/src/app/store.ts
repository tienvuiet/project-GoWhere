import { configureStore } from '@reduxjs/toolkit'
import { setupListeners } from '@reduxjs/toolkit/query'
import { authReducer, selectAccessToken } from '../features/auth/authSlice'
import { baseApi } from '../services/api/baseApi'
import { createRealtime } from '../services/websocket/realtimeEvents'
import { env } from '../shared/config/env'
import { moderationReducer } from '../features/admin/userModeration'

export function createAppStore() {
  return configureStore({
    reducer: { auth: authReducer, userModeration: moderationReducer, [baseApi.reducerPath]: baseApi.reducer },
    middleware: (defaults) => defaults().concat(baseApi.middleware),
    devTools: false,
  })
}

export const store = createAppStore()
export type AppDispatch = typeof store.dispatch
export type RootState = ReturnType<typeof store.getState>

export function startSessionLifecycle() {
  const stopListeners = setupListeners(store.dispatch)
  const realtime = createRealtime(env.websocketUrl, store.dispatch)
  let token = selectAccessToken(store.getState())
  void realtime.setToken(token)
  const unsubscribe = store.subscribe(() => {
    const nextToken = selectAccessToken(store.getState())
    if (token === nextToken) return
    token = nextToken
    for (const request of store.dispatch(baseApi.util.getRunningQueriesThunk())) request.abort()
    store.dispatch(baseApi.util.resetApiState())
    void realtime.setToken(token)
  })
  return () => {
    unsubscribe()
    stopListeners()
    void realtime.setToken(null)
  }
}
