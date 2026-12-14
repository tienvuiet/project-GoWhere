import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'
import type { BaseQueryFn } from '@reduxjs/toolkit/query'
import { selectAccessToken, sessionEnded } from '../../features/auth/authSlice'
import { env } from '../../shared/config/env'
import type { ApiError } from './apiTypes'

type Request = Pick<AxiosRequestConfig, 'url' | 'method' | 'params' | 'data' | 'headers' | 'withCredentials'> & {
  authenticated?: boolean
}

const client = axios.create({ baseURL: env.apiBaseUrl, timeout: 10_000, allowAbsoluteUrls: false })

export const axiosBaseQuery: BaseQueryFn<Request, unknown, ApiError> = async (request, api) => {
  const state = api.getState as () => Parameters<typeof selectAccessToken>[0]
  const token = request.authenticated === false ? null : selectAccessToken(state())
  const { authenticated: _authenticated, ...config } = request
  void _authenticated
  try {
    const { data } = await client.request({
      ...config,
      signal: api.signal,
      headers: token ? { ...config.headers, Authorization: 'Bearer ' + token } : config.headers,
    })
    return { data }
  } catch (cause) {
    if (axios.isCancel(cause)) {
      return { error: { status: 'NETWORK_ERROR', code: 'ABORTED', message: 'Yêu cầu đã được hủy.' } }
    }
    if (!axios.isAxiosError<{ error?: Omit<ApiError, 'status'> }>(cause) || !cause.response) {
      return { error: { status: 'NETWORK_ERROR', code: 'TRANSPORT_ERROR', message: 'Không thể kết nối máy chủ.' } }
    }
    const { status, data } = cause.response
    if (status === 401 && token && token === selectAccessToken(state())) {
      api.dispatch(sessionEnded())
    }
    return {
      error: {
        status,
        code: data?.error?.code ?? 'HTTP_ERROR',
        message: data?.error?.message ?? 'Yêu cầu không thành công.',
        requestId: data?.error?.requestId,
        fields: data?.error?.fields,
      },
    }
  }
}
