export interface MockContext {
  params?: Record<string, string>
  query?: Record<string, string | undefined>
}

export type MockHandler<TResult> = (context?: MockContext) => Promise<TResult>

export interface DefineMockHandlerOptions {
  delayMs?: number
}

export function mockDelay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Wraps a synchronous mock resolver with an artificial delay so loading
 * states can be exercised. Replace mock handlers with real API calls later.
 */
export function defineMockHandler<TResult>(
  resolver: (context: MockContext) => TResult | Promise<TResult>,
  { delayMs = 0 }: DefineMockHandlerOptions = {},
): MockHandler<TResult> {
  return async (context = {}) => {
    if (delayMs > 0) {
      await mockDelay(delayMs)
    }
    return resolver(context)
  }
}
