import { createApi } from '@reduxjs/toolkit/query/react'
import { apiTags } from './apiTags'
import { axiosBaseQuery } from './axiosBaseQuery'

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery,
  tagTypes: apiTags,
  refetchOnReconnect: true,
  endpoints: () => ({}),
})
