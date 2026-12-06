export interface ServiceWorkerContainerLike {
  register(scriptURL: string, options?: RegistrationOptions): Promise<unknown>
}

export interface RegisterServiceWorkerOptions {
  baseUrl?: string
  nav?: { serviceWorker?: ServiceWorkerContainerLike }
  win?: Pick<Window, 'addEventListener'>
}

/**
 * Registers the Workbox service worker on window load, guarding against missing
 * APIs and SecurityError rejections when storage/cookies are restricted.
 */
export function registerServiceWorker({
  baseUrl = import.meta.env.BASE_URL,
  nav = typeof navigator !== 'undefined' ? navigator : undefined,
  win = typeof window !== 'undefined' ? window : undefined,
}: RegisterServiceWorkerOptions = {}): void {
  try {
    const sw = nav?.serviceWorker
    if (!sw || !win) return
    win.addEventListener('load', () => {
      try {
        void sw.register(`${baseUrl}sw.js`, { scope: baseUrl }).catch(() => {})
      } catch {
        // best-effort; restricted environments keep running without offline cache
      }
    })
  } catch {
    // accessing navigator.serviceWorker can throw SecurityError when cookies are blocked
  }
}
