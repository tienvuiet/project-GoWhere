import { baseApi } from '../../../services/api/baseApi'
import type { ApiResponse } from '../../../services/api/apiTypes'
import type { CurrentUser } from '../types/session'

const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    currentUser: build.query<CurrentUser, void>({
      query: () => ({ url: '/auth/me' }),
      transformResponse: (response: ApiResponse<CurrentUser>) => response.data,
      providesTags: ['CurrentUser'],
    }),
  }),
})

export const { useCurrentUserQuery } = authApi
