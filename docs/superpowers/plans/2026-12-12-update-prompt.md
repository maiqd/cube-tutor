# Update Prompt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When a new version is waiting, show a Reload / Later bar and switch only when the learner clicks Reload.

**Architecture:** Change `vite-plugin-pwa` from `autoUpdate` to `prompt`, so the new service worker waits. Production boot loads `virtual:pwa-register` and, on `onNeedRefresh`, records the updater in a vanilla zustand store. `Layout` renders a strip from that store. Later sets a dismissed flag for this document only. Reload calls the updater with no arguments, which activates the waiting worker and reloads the page.

**Tech Stack:** Vite 8, `vite-plugin-pwa` ^2 (`virtual:pwa-register`), React, zustand vanilla, Vitest, Playwright

**Spec:** `docs/superpowers/specs/2026-12-12-update-prompt-design.md`

## Global Constraints

- Production only. `bootServiceWorker` loads the virtual module only when its `prod` argument is true. `devOptions.enabled` stays false. `injectRegister` stays false.
- `registerType` is `'prompt'`. Do not pass `onNeedReload`. Call the updater with no arguments (`reloadPage` is unused in this plugin version).
- `onOfflineReady` does nothing. No install banner, changelog, cube-reset warning, tour exception, or `registration.update()` timer.
- Dismiss lives in the zustand store, not `localStorage`. A new `createUpdatePromptStore()` starts undismissed.
- Copy, exact: en "A new version is ready." / "Reload" / "Later"; vi "Đã có phiên bản mới." / "Tải lại" / "Để sau". No "mình".
- The strip is a plain `div` immediately after the header and before `TourHost`. It does not take focus and its own rule has no `animation` or `transition`.
- Registration still returns without throwing when `serviceWorker` is missing or reading it throws `SecurityError`.
- No changes to `src/core/**`. `e2e/pwa.spec.ts` stays unchanged.
- `tsconfig.app.json` `compilerOptions.types` is explicit, so it must include `"vite-plugin-pwa/client"`.

## Review Focus

- Later, then `onNeedRefresh` again in the same document, shows the bar during a solve the learner already postponed (pinned in Task 4).
- Dismiss stored anywhere durable, so the next open never asks and they stay on the old version (pinned in Task 2: a new store shows, and the store does not write `localStorage`).
- Missing or throwing `serviceWorker` crashes startup (pinned in Task 4).
- The strip steals focus from the cube or a tour (pinned in Task 3).
- Prompt mode stops the first install from activating, or breaks the offline `#/practice` load (pinned in Task 4 by the existing `npm run test:pwa` suite, which is not edited).

---

### Task 1: Update-prompt copy

**Files:**
- Modify: `src/i18n/en.ts` (next to the `layout.*` keys)
- Modify: `src/i18n/vi.ts` (same keys)
- Test: `src/i18n/i18n.test.ts`

**Interfaces:**
- Consumes: `translate(locale, key)` from `src/i18n/index.ts`. `MessageKey` is `keyof typeof en`, and `vi` is `Record<MessageKey, string>`.
- Produces: `'update.ready'`, `'update.reload'`, `'update.later'` in both dictionaries.

- [ ] **Step 1: Write the failing test**

Add to `src/i18n/i18n.test.ts`:

```ts
describe('update prompt copy', () => {
  it('matches the spec in English and Vietnamese', () => {
    expect(translate('en', 'update.ready')).toBe('A new version is ready.')
    expect(translate('en', 'update.reload')).toBe('Reload')
    expect(translate('en', 'update.later')).toBe('Later')
    expect(translate('vi', 'update.ready')).toBe('Đã có phiên bản mới.')
    expect(translate('vi', 'update.reload')).toBe('Tải lại')
    expect(translate('vi', 'update.later')).toBe('Để sau')
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/i18n/i18n.test.ts -t "matches the spec in English and Vietnamese"`
Expected: FAIL (key missing or `format` throws on an undefined template).

- [ ] **Step 3: Add the three keys to `en` and `vi`**

In `src/i18n/en.ts`, next to the `layout.*` keys:

```ts
'update.ready': 'A new version is ready.',
'update.reload': 'Reload',
'update.later': 'Later',
```

In `src/i18n/vi.ts`, the same keys:

```ts
'update.ready': 'Đã có phiên bản mới.',
'update.reload': 'Tải lại',
'update.later': 'Để sau',
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/i18n/i18n.test.ts`
Expected: PASS (the new test and the existing en/vi placeholder parity test).

- [ ] **Step 5: Commit**

```bash
git add src/i18n/en.ts src/i18n/vi.ts src/i18n/i18n.test.ts
git commit -m "feat: add update-prompt copy"
```

---

### Task 2: Update-prompt store

**Files:**
- Create: `src/ui/state/updatePromptStore.ts`
- Test: `src/ui/state/updatePromptStore.test.ts`

**Interfaces:**
- Consumes: `createStore` from `zustand/vanilla`.
- Produces:

```ts
export interface UpdatePromptState {
  visible: boolean
  dismissed: boolean
  apply: (() => Promise<void>) | null
  show(apply: () => Promise<void>): void
  later(): void
  reload(): void
}

export function createUpdatePromptStore(): StoreApi<UpdatePromptState>
export const updatePromptStore: StoreApi<UpdatePromptState>
```

`StoreApi` is imported from `zustand/vanilla`. `dismissed` is state, not a closure, so tests can reset the singleton with `setState`.

- [ ] **Step 1: Write the failing test**

Create `src/ui/state/updatePromptStore.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest'
import { createUpdatePromptStore } from './updatePromptStore'

describe('createUpdatePromptStore', () => {
  it('starts hidden', () => {
    const store = createUpdatePromptStore()
    expect(store.getState().visible).toBe(false)
    expect(store.getState().dismissed).toBe(false)
    expect(store.getState().apply).toBeNull()
  })

  it('show records the updater and reveals the bar', () => {
    const store = createUpdatePromptStore()
    const apply = vi.fn().mockResolvedValue(undefined)
    store.getState().show(apply)
    expect(store.getState().visible).toBe(true)
    expect(store.getState().apply).toBe(apply)
  })

  it('a second show before Later replaces the updater', () => {
    const store = createUpdatePromptStore()
    const first = vi.fn().mockResolvedValue(undefined)
    const second = vi.fn().mockResolvedValue(undefined)
    store.getState().show(first)
    store.getState().show(second)
    store.getState().reload()
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })

  it('Later hides the bar and a later show in that store does nothing', () => {
    const store = createUpdatePromptStore()
    store.getState().show(async () => {})
    store.getState().later()
    expect(store.getState().visible).toBe(false)
    expect(store.getState().dismissed).toBe(true)
    store.getState().show(async () => {})
    expect(store.getState().visible).toBe(false)
  })

  it('a new store shows again after another store was dismissed', () => {
    const first = createUpdatePromptStore()
    first.getState().show(async () => {})
    first.getState().later()
    const next = createUpdatePromptStore()
    next.getState().show(async () => {})
    expect(next.getState().visible).toBe(true)
  })

  it('reload with no updater does not throw', () => {
    expect(() => createUpdatePromptStore().getState().reload()).not.toThrow()
  })

  it('does not write localStorage', () => {
    const before = localStorage.length
    const store = createUpdatePromptStore()
    store.getState().show(async () => {})
    store.getState().later()
    store.getState().reload()
    expect(localStorage.length).toBe(before)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/ui/state/updatePromptStore.test.ts`
Expected: FAIL (`createUpdatePromptStore` is not defined).

- [ ] **Step 3: Implement `createUpdatePromptStore` in `src/ui/state/updatePromptStore.ts`**

`show` returns immediately when `dismissed` is true; otherwise it stores `apply` and sets `visible` true. `later` sets `dismissed` true and `visible` false. `reload` calls `void apply?.()`. Export `updatePromptStore = createUpdatePromptStore()`. Do not import storage, `pwa.ts`, or React.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/ui/state/updatePromptStore.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/ui/state/updatePromptStore.ts src/ui/state/updatePromptStore.test.ts
git commit -m "feat: remember an update prompt until the next visit"
```

---

### Task 3: The reload bar

**Files:**
- Create: `src/ui/UpdatePrompt.tsx`
- Create: `src/ui/UpdatePrompt.test.tsx`
- Modify: `src/ui/Layout.tsx` (render the strip immediately after `</header>`, before `<TourHost />`)
- Modify: `src/ui/Layout.test.tsx`
- Modify: `src/ui/theme.ts` (`.ct-update` after the `.ct-header` rule, and the same mobile padding exception the header has)
- Modify: `src/test-setup.ts` (reset the singleton in the existing `beforeEach`)

**Interfaces:**
- Consumes: `updatePromptStore` from Task 2. `useT()` and the `update.*` keys from Task 1. `useStore` from `zustand`.
- Produces: `export function UpdatePrompt(): JSX.Element | null`

- [ ] **Step 1: Write the failing tests**

Create `src/ui/UpdatePrompt.test.tsx`:

```tsx
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { localeStore } from '../i18n/locale'
import { themeCss } from './theme'
import { UpdatePrompt } from './UpdatePrompt'
import { updatePromptStore } from './state/updatePromptStore'

afterEach(() => {
  cleanup()
  localeStore.getState().setLocale('en')
  updatePromptStore.setState({ visible: false, dismissed: false, apply: null })
})

test('renders nothing while no update is waiting', () => {
  render(<UpdatePrompt />)
  expect(screen.queryByRole('region', { name: 'A new version is ready.' })).not.toBeInTheDocument()
})

test('shows the spec copy and Reload calls the updater', () => {
  const apply = vi.fn().mockResolvedValue(undefined)
  updatePromptStore.getState().show(apply)
  render(<UpdatePrompt />)
  expect(screen.getByRole('region', { name: 'A new version is ready.' })).toHaveClass('ct-update')
  fireEvent.click(screen.getByRole('button', { name: 'Reload' }))
  expect(apply).toHaveBeenCalledOnce()
})

test('Later hides the strip', () => {
  updatePromptStore.getState().show(async () => {})
  render(<UpdatePrompt />)
  fireEvent.click(screen.getByRole('button', { name: 'Later' }))
  expect(screen.queryByRole('region', { name: 'A new version is ready.' })).not.toBeInTheDocument()
})

test('Vietnamese copy', () => {
  localeStore.getState().setLocale('vi')
  updatePromptStore.getState().show(async () => {})
  render(<UpdatePrompt />)
  expect(screen.getByRole('region', { name: 'Đã có phiên bản mới.' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Tải lại' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Để sau' })).toBeInTheDocument()
})

test('showing the strip does not move focus', () => {
  const previous = document.createElement('button')
  document.body.append(previous)
  previous.focus()
  try {
    updatePromptStore.getState().show(async () => {})
    render(<UpdatePrompt />)
    expect(document.activeElement).toBe(previous)
  } finally {
    previous.remove()
  }
})

test('the strip rule does not animate', () => {
  const start = themeCss.indexOf('.ct-update {')
  expect(start).toBeGreaterThan(-1)
  const rule = themeCss.slice(start, themeCss.indexOf('}', start) + 1)
  expect(rule).not.toMatch(/animation|transition/)
})
```

Add to `src/ui/Layout.test.tsx`:

```tsx
test('a dismissed update stays dismissed after a route change', () => {
  updatePromptStore.getState().show(async () => {})
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<h1>Hi</h1>} />
          <Route path="/practice" element={<h1>Practice</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Later' }))
  fireEvent.click(screen.getByRole('link', { name: 'Practice' }))
  expect(screen.queryByRole('region', { name: 'A new version is ready.' })).not.toBeInTheDocument()
})
```

Import `updatePromptStore` in that test file. In `src/test-setup.ts`, inside the existing `beforeEach`, add `updatePromptStore.setState({ visible: false, dismissed: false, apply: null })`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/ui/UpdatePrompt.test.tsx src/ui/Layout.test.tsx`
Expected: FAIL (`UpdatePrompt` is not defined, and the Layout test cannot find Later).

- [ ] **Step 3: Implement the strip**

`UpdatePrompt` reads `visible` with `useStore`. When it is false, return `null`. Otherwise a `div` with `className="ct-update"`, `role="region"`, and `aria-labelledby="ct-update-ready"`. The paragraph `id="ct-update-ready"` is `t('update.ready')`. Reload is `type="button"` `className="ct-btn"` calling `updatePromptStore.getState().reload()`. Later is `type="button"` `className="ct-btn ct-btn-secondary"` calling `later()`. Do not use `motion`, and do not call `focus()`.

In `src/ui/theme.ts`, immediately after the `.ct-header` rule:

```css
.ct-update { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ct-space-sm) var(--ct-space-md); padding: var(--ct-space-sm) var(--ct-space-md); background: var(--ct-surface); border-bottom: var(--ct-bw) solid var(--ct-border); }
.ct-update p { margin: 0; flex: 1 1 auto; }
```

Inside the existing `@media (max-width: 40rem)` block, next to the `.ct-header` padding override, add `.ct-update { padding: var(--ct-space-xs) var(--ct-space-sm); }`. Do not add `.ct-update` to the `prefers-reduced-motion` transition list or to the box-shadow group. `.ct-btn` already transitions only under `prefers-reduced-motion: no-preference`.

In `Layout`, render `<UpdatePrompt />` immediately after the header, before `<TourHost />`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/ui/UpdatePrompt.test.tsx src/ui/Layout.test.tsx`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/ui/UpdatePrompt.tsx src/ui/UpdatePrompt.test.tsx src/ui/Layout.tsx src/ui/Layout.test.tsx src/ui/theme.ts src/test-setup.ts
git commit -m "feat: show a reload bar when a new version is waiting"
```

---

### Task 4: Prompt registration

**Files:**
- Modify: `src/ui/pwa.ts`
- Modify: `src/ui/pwa.test.ts`
- Modify: `src/main.tsx` (replace the `registerServiceWorker()` call)
- Modify: `vite.config.ts` (`registerType` only)
- Modify: `tsconfig.app.json` (`compilerOptions.types`)
- Modify: `CLAUDE.md` (the PWA bullet)
- Modify: `docs/superpowers/specs/2026-12-06-pwa-design.md` (one supersede line under the status)
- Test: `src/ui/pwa.test.ts`
- Unchanged: `e2e/pwa.spec.ts`

**Interfaces:**
- Consumes: `updatePromptStore.show` from Task 2. `registerSW` from `virtual:pwa-register`.
- Produces:

```ts
export type PwaRegister = (options?: {
  onNeedRefresh?: () => void
  onOfflineReady?: () => void
  onRegisterError?: (error: unknown) => void
}) => (reloadPage?: boolean) => Promise<void>

export interface RegisterServiceWorkerOptions {
  nav?: { serviceWorker?: unknown }
  register?: PwaRegister
}

export function registerServiceWorker(options?: RegisterServiceWorkerOptions): void

export function bootServiceWorker(
  prod: boolean,
  load: () => Promise<{ registerSW: PwaRegister }>,
  nav?: { serviceWorker?: unknown },
): void
```

Remove `ServiceWorkerContainerLike`, `baseUrl`, and `win`. The plugin owns the script URL and the load wait.

- [ ] **Step 1: Rewrite `src/ui/pwa.test.ts`**

Replace the file with tests that import `registerServiceWorker`, `bootServiceWorker`, and `updatePromptStore`. Reset the store at the start of each test with `updatePromptStore.setState({ visible: false, dismissed: false, apply: null })`.

```ts
import { describe, expect, it, vi } from 'vitest'
import { bootServiceWorker, registerServiceWorker, type PwaRegister } from './pwa'
import { updatePromptStore } from './state/updatePromptStore'

function readyNav() {
  return { serviceWorker: { register: vi.fn() } }
}

describe('registerServiceWorker', () => {
  it('does not throw or register when serviceWorker is absent or throws on access', () => {
    const throwingNav = Object.defineProperty({}, 'serviceWorker', {
      get() {
        throw new DOMException('Blocked', 'SecurityError')
      },
    })
    const register = vi.fn()
    expect(() => registerServiceWorker({ nav: {}, register })).not.toThrow()
    expect(() => registerServiceWorker({ nav: throwingNav, register })).not.toThrow()
    expect(register).not.toHaveBeenCalled()
  })

  it('onNeedRefresh shows the bar, onOfflineReady does not, and onNeedReload is omitted', () => {
    updatePromptStore.setState({ visible: false, dismissed: false, apply: null })
    let refresh: (() => void) | undefined
    let offline: (() => void) | undefined
    const updater = vi.fn().mockResolvedValue(undefined)
    const register: PwaRegister = (options) => {
      expect(options).not.toHaveProperty('onNeedReload')
      refresh = options?.onNeedRefresh
      offline = options?.onOfflineReady
      return updater
    }
    registerServiceWorker({ nav: readyNav(), register })
    offline?.()
    expect(updatePromptStore.getState().visible).toBe(false)
    refresh?.()
    expect(updatePromptStore.getState().visible).toBe(true)
    updatePromptStore.getState().reload()
    expect(updater).toHaveBeenCalledOnce()
    expect(updater).toHaveBeenCalledWith()
  })

  it('a second onNeedRefresh after Later stays hidden', () => {
    updatePromptStore.setState({ visible: false, dismissed: false, apply: null })
    let refresh: (() => void) | undefined
    const register: PwaRegister = (options) => {
      refresh = options?.onNeedRefresh
      return async () => {}
    }
    registerServiceWorker({ nav: readyNav(), register })
    refresh?.()
    updatePromptStore.getState().later()
    refresh?.()
    expect(updatePromptStore.getState().visible).toBe(false)
  })

  it('swallows a throwing register and a register error', () => {
    updatePromptStore.setState({ visible: false, dismissed: false, apply: null })
    expect(() =>
      registerServiceWorker({
        nav: readyNav(),
        register: () => {
          throw new DOMException('Blocked', 'SecurityError')
        },
      }),
    ).not.toThrow()
    const register: PwaRegister = (options) => {
      options?.onRegisterError?.(new DOMException('Blocked', 'SecurityError'))
      return async () => {}
    }
    expect(() => registerServiceWorker({ nav: readyNav(), register })).not.toThrow()
    expect(updatePromptStore.getState().visible).toBe(false)
  })
})

describe('bootServiceWorker', () => {
  it('does not load the module when prod is false', () => {
    const load = vi.fn()
    bootServiceWorker(false, load, readyNav())
    expect(load).not.toHaveBeenCalled()
  })

  it('loads and registers when prod is true', async () => {
    const register = vi.fn().mockReturnValue(async () => {})
    const load = vi.fn().mockResolvedValue({ registerSW: register })
    bootServiceWorker(true, load, readyNav())
    await vi.waitFor(() => expect(register).toHaveBeenCalledOnce())
  })

  it('swallows a rejected import', async () => {
    const load = vi.fn().mockRejectedValue(new Error('missing'))
    expect(() => bootServiceWorker(true, load, readyNav())).not.toThrow()
    await Promise.resolve()
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/ui/pwa.test.ts`
Expected: FAIL (`bootServiceWorker` is not exported, or `onNeedRefresh` never shows the bar).

- [ ] **Step 3: Implement registration**

`registerServiceWorker` reads `nav?.serviceWorker` inside `try/catch` and returns when it is missing or that read throws. It returns when `register` is omitted. Otherwise:

```ts
let update: () => Promise<void> = async () => {}
try {
  update = options.register({
    onNeedRefresh() {
      updatePromptStore.getState().show(() => update())
    },
    onOfflineReady() {},
    onRegisterError() {},
  })
} catch {
  // restricted environments keep running without the prompt
}
```

The wrapper `() => update()` is required so a synchronous `onNeedRefresh` still calls the function `register` returned. Do not pass `onNeedReload`.

`bootServiceWorker` returns immediately when `prod` is false. Otherwise `void load().then(({ registerSW }) => registerServiceWorker({ register: registerSW, nav })).catch(() => {})`. Default `nav` to `navigator` when the argument is omitted, with the same access guard already inside `registerServiceWorker`.

In `src/main.tsx`, replace the production `registerServiceWorker()` call with:

```ts
bootServiceWorker(import.meta.env.PROD, () => import('virtual:pwa-register'))
```

In `vite.config.ts`, change `registerType: 'autoUpdate'` to `registerType: 'prompt'`. Change nothing else in that plugin block.

In `tsconfig.app.json`, set `compilerOptions.types` to `["vite/client", "vite-plugin-pwa/client", "vitest/globals"]`.

In `CLAUDE.md`, in the PWA bullet, replace `autoUpdate` with `prompt`, and add that a waiting update shows a Reload / Later bar from `updatePromptStore`; Later hides it until the next document load.

Under the status line of `docs/superpowers/specs/2026-12-06-pwa-design.md`, add: silent auto-update and the "no update-available toast" non-goal are superseded by `docs/superpowers/specs/2026-12-12-update-prompt-design.md`.

- [ ] **Step 4: Run the unit tests to verify they pass**

Run: `npx vitest run src/ui/pwa.test.ts src/ui/state/updatePromptStore.test.ts src/ui/UpdatePrompt.test.tsx src/ui/Layout.test.tsx src/i18n/i18n.test.ts`
Expected: PASS

- [ ] **Step 5: Run the existing PWA suite**

Run: `npm run test:pwa`
Expected: PASS. Do not edit `e2e/pwa.spec.ts`. The first install still reaches `activated`, the scope still ends with `/cube-tutor/`, and `#/practice` still renders offline. The bar does not appear in that suite because nothing installs a second worker.

- [ ] **Step 6: Commit**

```bash
git add src/ui/pwa.ts src/ui/pwa.test.ts src/main.tsx vite.config.ts tsconfig.app.json CLAUDE.md docs/superpowers/specs/2026-12-06-pwa-design.md
git commit -m "feat: prompt to reload after a deploy"
```
