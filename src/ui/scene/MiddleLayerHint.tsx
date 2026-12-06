import { useCallback, useEffect, useRef, useState } from 'react'

export const MIDDLE_LAYER_HINT =
  "The middle layer can't be turned here — this tutor uses face turns only (U D L R F B). Try turning an outer face."

/** Auto-dismiss delay. */
export const HINT_MS = 4000

/** Visible state for a transient hint: `show()` (re)starts the timer, `dismiss()` hides it now. */
export function useTransientHint(ms = HINT_MS) {
  const [visible, setVisible] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const dismiss = useCallback(() => {
    clearTimeout(timer.current)
    setVisible(false)
  }, [])
  const show = useCallback(() => {
    clearTimeout(timer.current)
    setVisible(true)
    timer.current = setTimeout(() => setVisible(false), ms)
  }, [ms])
  useEffect(() => () => clearTimeout(timer.current), [])
  return { visible, show, dismiss }
}

/**
 * Friendly, non-blocking note for slice moves (a drag from a middle band, or M/E/S keys).
 * A polite status region, mounted only while shown (so screens never carry an empty extra status).
 */
export function MiddleLayerHint({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  if (!visible) return null
  return (
    <div className="ct-hint-region">
      <div className="ct-hint" role="status" aria-live="polite">
        <p>{MIDDLE_LAYER_HINT}</p>
        <button type="button" className="ct-hint-close" onClick={onDismiss} aria-label="Dismiss hint">
          Got it
        </button>
      </div>
    </div>
  )
}
