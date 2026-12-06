import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/** True when the user asked the OS for reduced motion. Safe where matchMedia is missing (jsdom/SSR). */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(QUERY).matches
    : false
}

/**
 * Calls `listener` whenever the OS setting changes. Returns an unsubscribe.
 * A no-op where matchMedia (or its change events) is unavailable.
 */
export function subscribeReducedMotion(listener: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
  const mql = window.matchMedia(QUERY)
  if (typeof mql.addEventListener !== 'function') return () => {}
  mql.addEventListener('change', listener)
  return () => mql.removeEventListener('change', listener)
}

/** Live value of the OS setting (re-renders on change). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false)
}
