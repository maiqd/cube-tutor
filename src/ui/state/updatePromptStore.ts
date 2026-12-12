import { createStore, type StoreApi } from 'zustand/vanilla'

export interface UpdatePromptState {
  visible: boolean
  dismissed: boolean
  apply: (() => Promise<void>) | null
  show(apply: () => Promise<void>): void
  later(): void
  reload(): void
}

export function createUpdatePromptStore(): StoreApi<UpdatePromptState> {
  return createStore<UpdatePromptState>()((set, get) => ({
    visible: false,
    dismissed: false,
    apply: null,
    show(apply) {
      if (get().dismissed) return
      set({ apply, visible: true })
    },
    later() {
      set({ dismissed: true, visible: false })
    },
    reload() {
      void get().apply?.()
    },
  }))
}

export const updatePromptStore = createUpdatePromptStore()
