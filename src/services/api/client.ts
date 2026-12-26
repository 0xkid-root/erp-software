import { appConfig } from '@/config/app-config'

import type { ApiErrorBody, ApiRequestOptions, QueryParams } from './types'

export interface ApiErrorOptions {
  status: number
  code?: string
  details?: Record<string, string[]>
  cause?: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly details?: Record<string, string[]>

  constructor(message: string, options: ApiErrorOptions) {
    super(message, { cause: options.cause })
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
    this.details = options.details
  }
}

function appendQuery(url: string, query?: QueryParams): string {
  if (!query) return url

  const searchParams = new URLSearchParams()
  for (const [key, rawValue] of Object.entries(query)) {
    const values = Array.isArray(rawValue) ? rawValue : [rawValue]
    for (const value of values) {
      if (value === undefined || value === null) continue
      searchParams.append(key, String(value))
    }
  }

  const queryString = searchParams.toString()
  if (!queryString) return url
  return `${url}${url.includes('?') ? '&' : '?'}${queryString}`
}

function isRawBody(body: unknown): body is BodyInit {
  return (
    typeof body === 'string' ||
    body instanceof FormData ||
    body instanceof URLSearchParams ||
    body instanceof Blob ||
    body instanceof ArrayBuffer ||
    ArrayBuffer.isView(body) ||
    body instanceof ReadableStream
  )
}

async function readErrorBody(response: Response): Promise<Partial<ApiErrorBody>> {
  try {
    const text = await response.text()
    if (!text) return {}
    const parsed: unknown = JSON.parse(text)
    if (parsed && typeof parsed === 'object') {
      return parsed as Partial<ApiErrorBody>
    }
    return { message: text }
  } catch {
    return {}
  }
}

export class ApiClient {
  private readonly baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '')
  }

  async request<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query, headers, ...init } = options
    const requestHeaders = new Headers(headers)

    if (!requestHeaders.has('Accept')) {
      requestHeaders.set('Accept', 'application/json')
    }

    let requestBody: BodyInit | undefined
    if (body !== undefined && body !== null) {
      if (isRawBody(body)) {
        requestBody = body
      } else {
        requestBody = JSON.stringify(body)
        if (!requestHeaders.has('Content-Type')) {
          requestHeaders.set('Content-Type', 'application/json')
        }
      }
    }

    const response = await fetch(appendQuery(`${this.baseUrl}${path}`, query), {
      ...init,
      method,
      body: requestBody,
      headers: requestHeaders,
    })

    if (!response.ok) {
      const errorBody = await readErrorBody(response)
      throw new ApiError(
        errorBody.message ?? `Request failed with status ${response.status}`,
        {
          status: response.status,
          code: errorBody.code,
          details: errorBody.details,
        },
      )
    }

    if (response.status === 204) {
      return undefined as T
    }

    return (await response.json()) as T
  }

  get<T>(path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' })
  }

  post<T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body })
  }

  put<T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PUT', body })
  }

  patch<T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH', body })
  }

  delete<T>(path: string, options?: Omit<ApiRequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' })
  }
}

export const apiClient = new ApiClient(appConfig.apiBaseUrl)
