import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useStore } from 'zustand'
import { useT } from '../../i18n'
import { tourStore } from '../state/tourStore'
import { placeCard, type Placement } from './placement'
import { TourIllustration } from './TourIllustration'
import { TOUR_STEPS } from './tourSteps'

const CARD_W = 340
const PAD = 6
/** Below this width the card docks to the bottom and no cut-out is drawn. */
const WIDE = 720

interface Box {
  top: number
  left: number
  width: number
  height: number
}

function findTarget(selector: string | undefined): Box | null {
  if (!selector || typeof window === 'undefined' || window.innerWidth < WIDE) return null
  const el = document.querySelector(`[data-tour="${selector}"]`)
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width === 0 || r.height === 0) return null
  return { top: r.top, left: r.left, width: r.width, height: r.height }
}

export function TourCard() {
  const t = useT()
  const active = useStore(tourStore, (s) => s.active)
  const stepIndex = useStore(tourStore, (s) => s.stepIndex)
  const dialogRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box | null>(null)
  const [placement, setPlacement] = useState<Placement | null>(null)
  const illRef = useRef(0)
  const compactRef = useRef(false)
  const open = active !== null
  const step = active ? TOUR_STEPS[active][stepIndex] : undefined
  const target = step?.target

  // Focus the dialog on open; hand focus back to whatever had it on close.
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()
    return () => prev?.focus?.()
  }, [open])

  // Track the target's position (scroll it into view first, then follow resizes).
  useEffect(() => {
    if (!open) return
    const update = () => setBox(findTarget(target))
    document.querySelector(`[data-tour="${target}"]`)?.scrollIntoView?.({ block: 'center' })
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [open, target, stepIndex])

  // Place the card from its *measured* size (full size even when currently compact).
  useLayoutEffect(() => {
    const el = dialogRef.current
    if (!open || !box || !el) {
      compactRef.current = false
      setPlacement(null)
      return
    }
    const ill = el.querySelector('.ct-tour-ill')
    if (ill && !compactRef.current) illRef.current = ill.getBoundingClientRect().height + 8
    const illH = step?.illustration ? illRef.current : 0
    const h = el.getBoundingClientRect().height + (compactRef.current ? illH : 0)
    const next = placeCard(box, window.innerWidth, window.innerHeight, { w: CARD_W, h, illH })
    compactRef.current = next.compact
    setPlacement((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
  }, [open, box, stepIndex, step])

  if (!active || !step) return null
  const steps = TOUR_STEPS[active]
  const last = stepIndex === steps.length - 1
  const { next, back, close } = tourStore.getState()

  const style = placement?.style
  const mode = placement ? 'free' : 'docked'
  const compact = placement?.compact === true

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
      return
    }
    if (e.key !== 'Tab') return
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button') ?? [])
    if (items.length === 0) return
    const first = items[0]
    const lastItem = items[items.length - 1]
    const here = document.activeElement
    if (e.shiftKey && (here === first || here === dialogRef.current)) {
      e.preventDefault()
      lastItem.focus()
    } else if (!e.shiftKey && here === lastItem) {
      e.preventDefault()
      first.focus()
    }
  }

  return (
    <div className={`ct-tour-backdrop${box ? ' ct-tour-backdrop-spot' : ''}`}>
      {box && (
        <div
          className="ct-tour-spot"
          aria-hidden="true"
          style={{ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 }}
        />
      )}
      <div
        ref={dialogRef}
        className={`ct-tour-card${mode === 'docked' ? ' ct-tour-card-docked' : ''}${compact ? ' ct-tour-card-compact' : ''}`}
        style={style}
        role="dialog"
        aria-modal="true"
        aria-label={t('tour.dialog.label')}
        aria-labelledby="ct-tour-title"
        aria-describedby="ct-tour-body"
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        {step.illustration && <TourIllustration kind={step.illustration} />}
        <p className="ct-tour-progress">{t('tour.progress', { n: stepIndex + 1, total: steps.length })}</p>
        <h2 id="ct-tour-title">{t(step.titleKey)}</h2>
        <p id="ct-tour-body">{t(step.bodyKey)}</p>
        <div className="ct-tour-actions">
          <button type="button" className="ct-toggle" onClick={close}>
            {t('tour.skip')}
          </button>
          {stepIndex > 0 && (
            <button type="button" className="ct-toggle" onClick={back}>
              {t('tour.back')}
            </button>
          )}
          <button type="button" className="ct-btn" onClick={() => next(steps.length)}>
            {last ? t('tour.done') : t('tour.next')}
          </button>
        </div>
      </div>
    </div>
  )
}
