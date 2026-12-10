export interface ApiResponse<T> {
  data: T
  meta?: { page: number; size: number; totalElements: number; totalPages: number }
}

export interface ApiError {
  status: number | 'NETWORK_ERROR'
  code: string
  message: string
  requestId?: string
  fields?: Record<string, string>
}
