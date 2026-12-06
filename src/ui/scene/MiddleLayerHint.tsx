import { useCallback, useEffect, useRef, useState } from 'react'

export const MIDDLE_LAYER_HINT =
  "The middle layer can't be turned here — this tutor uses face turns only (U D L R F B). Try turning an outer face."

/** Auto-dismiss delay for a pointer-triggered hint. */
export const HINT_MS = 4000
/** Longer delay when a key triggered it: keyboard and screen-reader users need more time (WCAG 2.2.1). */
export const HINT_KEY_MS = 8000

/**
 * Visible state for a transient hint. `show(ms)` (re)starts the timer, `dismiss()` hides it now,
 * `pause()` stops the countdown while the hint is hovered or focused and `resume()` restarts it in full.
 */
export function useTransientHint() {
  const [visible, setVisible] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const delay = useRef(HINT_MS)
  const start = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setVisible(false), delay.current)
  }, [])
  const dismiss = useCallback(() => {
    clearTimeout(timer.current)
    setVisible(false)
  }, [])
  const show = useCallback(
    (ms: number = HINT_MS) => {
      delay.current = ms
      setVisible(true)
      start()
    },
    [start],
  )
  const pause = useCallback(() => clearTimeout(timer.current), [])
  useEffect(() => () => clearTimeout(timer.current), [])
  return { visible, show, dismiss, pause, resume: start }
}

interface HintProps {
  visible: boolean
  onDismiss: () => void
  onPause?: () => void
  onResume?: () => void
}

/**
 * Friendly, non-blocking note for slice moves (a drag from a middle band, or M/E/S keys).
 * The polite status container is always mounted (empty) so screen readers announce the text
 * when it is added; only the message and dismiss button come and go. Hover or focus pauses the timer.
 */
export function MiddleLayerHint({ visible, onDismiss, onPause, onResume }: HintProps) {
  return (
    <div className="ct-hint-region" role="status" aria-live="polite" aria-label="Hint" data-testid="cube-hint">
      {visible && (
        <div className="ct-hint" onMouseEnter={onPause} onMouseLeave={onResume} onFocus={onPause} onBlur={onResume}>
          <p>{MIDDLE_LAYER_HINT}</p>
          <button type="button" className="ct-hint-close" onClick={onDismiss} aria-label="Dismiss hint">
            Got it
          </button>
        </div>
      )}
    </div>
  )
}
