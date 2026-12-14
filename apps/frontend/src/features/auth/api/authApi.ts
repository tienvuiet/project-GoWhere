import { baseApi } from '../../../services/api/baseApi'
import type { ApiResponse } from '../../../services/api/apiTypes'
import { selectAccessToken } from '../authSlice'
import type { CurrentUser } from '../types/session'
import { landingPage } from '../types/session'

type Registration = { email: string; username: string; displayName: string; password: string }

const authApi = baseApi.injectEndpoints({
  // Vite can reload this module while the shared API instance stays alive.
  overrideExisting: import.meta.hot !== undefined,
  endpoints: (build) => ({
    register: build.mutation<void, Registration>({
      query: (data) => ({
        url: '/auth/register',
        method: 'POST',
        data,
        authenticated: false,
        headers: { 'X-GoWhere-CSRF': '1' },
      }),
      transformResponse: () => undefined,
    }),
    currentUser: build.query<CurrentUser, void>({
      query: () => ({ url: '/auth/me' }),
      transformResponse: (response: ApiResponse<CurrentUser>) => response.data,
      providesTags: ['CurrentUser'],
    }),
    logout: build.mutation<void, void>({
      async queryFn(_arg, { getState, signal }, _options, request) {
        const currentToken = () => selectAccessToken(getState() as Parameters<typeof selectAccessToken>[0])
        const token = currentToken()
        // Handle the bearer here so a 401 doesn't end the local session before cookie logout.
        const signOut = (bearer?: string | null) => request({
          url: '/auth/logout', method: 'POST', withCredentials: true, authenticated: false,
          headers: { 'X-GoWhere-CSRF': '1', ...(bearer && { Authorization: `Bearer ${bearer}` }) },
        })
        let result = await signOut(token)
        if (result.error?.status === 401 && token && currentToken() === token && !signal.aborted) {
          result = await signOut()
        }
        return result.error ? { error: result.error } : { data: undefined }
      },
    }),
    login: build.mutation<{ token: string; user: CurrentUser; path: string }, { email: string; password: string }>({
      async queryFn(data, { signal }, _options, request) {
        const login = await request({
          url: '/auth/login', method: 'POST', data, authenticated: false,
          headers: { 'X-GoWhere-CSRF': '1' }, withCredentials: true,
        })
        if (login.error) return { error: login.error }
        const token = (login.data as ApiResponse<{ accessToken: string }>)?.data?.accessToken
        const invalidSession = { status: 403, code: 'INVALID_PROFILE', message: 'Không thể xác minh quyền truy cập.' }
        if (typeof token !== 'string' || !token.trim()) return { error: invalidSession }

        const profile = await request({
          url: '/auth/me', authenticated: false, headers: { Authorization: `Bearer ${token}` },
        })
        if (profile.error) return { error: { ...profile.error, code: 'PROFILE_REQUEST_FAILED' } }
        const user = (profile.data as ApiResponse<CurrentUser>)?.data
        const path = user?.subject && landingPage(user.roles)
        if (!path || signal.aborted) return { error: invalidSession }

        return { data: { token, user, path } }
      },
    }),
  }),
})

export const { useCurrentUserQuery, useRegisterMutation, useLoginMutation, useLogoutMutation } = authApi

export const cacheCurrentUser = (user: CurrentUser) =>
  authApi.util.upsertQueryEntries([{ endpointName: 'currentUser', arg: undefined, value: user }])
