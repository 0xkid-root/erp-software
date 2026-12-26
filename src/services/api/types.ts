export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type QueryValue = string | number | boolean | null | undefined

export type QueryParams = Record<string, QueryValue | QueryValue[]>

export interface ApiRequestOptions
  extends Omit<RequestInit, 'method' | 'body' | 'headers'> {
  method?: HttpMethod
  body?: unknown
  query?: QueryParams
  headers?: HeadersInit
}

export interface ApiErrorBody {
  message: string
  code?: string
  details?: Record<string, string[]>
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
