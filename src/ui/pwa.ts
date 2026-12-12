import { updatePromptStore } from './state/updatePromptStore'

export type PwaRegister = (options?: {
  onNeedRefresh?: () => void
  onOfflineReady?: () => void
  onRegisterError?: (error: unknown) => void
}) => (reloadPage?: boolean) => Promise<void>

export interface RegisterServiceWorkerOptions {
  nav?: { serviceWorker?: unknown }
  register?: PwaRegister
}

/**
 * Registers the Workbox prompt updater when service workers are available,
 * guarding against missing APIs and SecurityError under restricted storage.
 */
export function registerServiceWorker({
  nav = typeof navigator !== 'undefined' ? navigator : undefined,
  register,
}: RegisterServiceWorkerOptions = {}): void {
  try {
    if (!nav?.serviceWorker || !register) return
  } catch {
    // accessing navigator.serviceWorker can throw SecurityError when cookies are blocked
    return
  }

  let update: () => Promise<void> = async () => {}
  try {
    update = register({
      onNeedRefresh() {
        updatePromptStore.getState().show(() => update())
      },
      onOfflineReady() {},
      onRegisterError() {},
    })
  } catch {
    // restricted environments keep running without the prompt
  }
}

export function bootServiceWorker(
  prod: boolean,
  load: () => Promise<{ registerSW: PwaRegister }>,
  nav?: { serviceWorker?: unknown },
): void {
  if (!prod) return
  void load()
    .then(({ registerSW }) => registerServiceWorker({ register: registerSW, nav }))
    .catch(() => {})
}
