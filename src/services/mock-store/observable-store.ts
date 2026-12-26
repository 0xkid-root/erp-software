/**
 * Tiny observable state container used by the frontend mock database.
 * It is intentionally framework-agnostic: feature services mutate it, and
 * `src/mocks/react.ts` exposes a React binding for live re-renders.
 */
export interface ObservableStore<T> {
  getState: () => T
  subscribe: (listener: () => void) => () => void
  setState: (updater: (current: T) => T) => void
  reset: () => void
}

export function createObservableStore<T>(createInitialState: () => T): ObservableStore<T> {
  let state = createInitialState()
  const listeners = new Set<() => void>()

  function emit() {
    for (const listener of listeners) {
      listener()
    }
  }

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    setState: (updater) => {
      const next = updater(state)
      if (next === state) {
        return
      }
      state = next
      emit()
    },
    reset: () => {
      state = createInitialState()
      emit()
    },
  }
}
