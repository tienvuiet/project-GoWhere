import { baseApi } from './baseApi'
import type { ApiResponse } from './apiTypes'

interface Status {
  status: 'UP'
}

export const statusApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    status: build.query<Status, void>({
      query: () => ({ url: '/status', authenticated: false }),
      transformResponse: (response: ApiResponse<Status>) => response.data,
      providesTags: ['Status'],
    }),
  }),
})

export const { useStatusQuery } = statusApi
