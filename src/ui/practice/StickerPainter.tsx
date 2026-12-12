import { useCallback, useRef, useState, type KeyboardEvent } from 'react'
import { colorCounts, emptyPaint, isCenter, paintSticker, toCubeState, unpainted, type Paint } from '../../core/cube/paint'
import type { Sticker } from '../../core/cube/types'
import { validate } from '../../core/cube/validate'
import { tm, useT, type MessageKey } from '../../i18n'
import { STICKER_COLORS } from '../scene/cubeGeometry'
import { CameraError, FaceScan, type CameraErrorKind } from './FaceScan'
import { closeSession, initialSession, type ScanSession } from './scanSession'

type FaceId = 'U' | 'R' | 'F' | 'D' | 'L' | 'B'

/** Net layout: where each face sits in a 12 x 9 sticker grid (1-based column/row of its top-left). */
const FACES: { id: FaceId; start: number; col: number; row: number }[] = [
  { id: 'U', start: 0, col: 4, row: 1 },
  { id: 'L', start: 36, col: 1, row: 4 },
  { id: 'F', start: 18, col: 4, row: 4 },
  { id: 'R', start: 9, col: 7, row: 4 },
  { id: 'B', start: 45, col: 10, row: 4 },
  { id: 'D', start: 27, col: 4, row: 7 },
]

const PALETTE: Sticker[] = ['W', 'Y', 'R', 'O', 'G', 'B']

const colorLabel = (id: Sticker): MessageKey => `practice.painted.color.${id}`
const faceLabel = (id: FaceId): MessageKey => `practice.painted.face.${id}`

export function StickerPainter({ paint, onChange }: { paint: Paint; onChange(next: Paint): void }) {
  const t = useT()
  const [selected, setSelected] = useState<Sticker>('W')
  const [view, setView] = useState<'net' | 'scan'>('net')
  const [session, setSession] = useState<ScanSession>(initialSession())
  const [cameraError, setCameraError] = useState<CameraErrorKind | null>(null)
  const failCamera = useCallback((kind: CameraErrorKind) => {
    setCameraError(kind)
    setView('net')
    setSession((current) => closeSession(current))
  }, [])
  const swatches = useRef<Record<string, HTMLButtonElement | null>>({})

  /** ARIA radio-group keyboard pattern: arrows move the selection (wrapping) and focus. */
  const onPaletteKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (step === 0) return
    e.preventDefault()
    const next = PALETTE[(PALETTE.indexOf(selected) + step + PALETTE.length) % PALETTE.length]
    setSelected(next)
    swatches.current[next]?.focus()
  }
  const counts = colorCounts(paint)
  const left = unpainted(paint)
  const state = toCubeState(paint)
  const verdict = state === null ? null : validate(state)

  let status: string
  let invalid = false
  if (verdict === null) status = t('practice.painted.left', { n: left })
  else if (verdict.ok) status = t('practice.painted.valid')
  else {
    status = tm(t, verdict.reason)
    invalid = true
  }

  return (
    <div className="ct-painter">
      <p>{t('practice.painted.intro')}</p>

      <div className="ct-painter-tabs">
        <button
          type="button"
          className={view === 'net' ? 'ct-painter-tab ct-painter-tab-active' : 'ct-btn ct-btn-secondary'}
          aria-pressed={view === 'net'}
          onClick={() => {
            setView('net')
            setSession((current) => closeSession(current))
          }}
        >
          {t('practice.mode.painted')}
        </button>
        <button
          type="button"
          className={view === 'scan' ? 'ct-painter-tab ct-painter-tab-active' : 'ct-btn ct-btn-secondary'}
          aria-pressed={view === 'scan'}
          onClick={() => {
            setCameraError(null)
            setView('scan')
          }}
        >
          {t('practice.painted.camera')}
        </button>
      </div>

      {cameraError ? (
        <p role="status" className="ct-field-error">
          {t(cameraError === CameraError.Denied ? 'practice.scan.permissionDenied' : 'practice.scan.unavailable')}
        </p>
      ) : null}

      {view === 'scan' ? (
        <FaceScan
          paint={paint}
          session={session}
          onSession={setSession}
          onPaint={onChange}
          onClose={() => {
            setView('net')
            setSession((current) => closeSession(current))
          }}
          onError={failCamera}
        />
      ) : (
        <>
      <div role="radiogroup" aria-label={t('practice.painted.palette')} className="ct-painter-palette" onKeyDown={onPaletteKey}>
        {PALETTE.map((c) => (
          <button
            key={c}
            ref={(el) => {
              swatches.current[c] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected === c}
            tabIndex={selected === c ? 0 : -1}
            className={`ct-swatch${selected === c ? ' ct-swatch-on' : ''}`}
            onClick={() => setSelected(c)}
          >
            <span className="ct-swatch-chip" style={{ background: STICKER_COLORS[c] }} aria-hidden="true" />
            {t(colorLabel(c))}
          </button>
        ))}
      </div>

      <div className="ct-net">
        {FACES.map((f) => (
          <div key={f.id} className="ct-net-face" style={{ gridColumn: `${f.col} / span 3`, gridRow: `${f.row} / span 3` }}>
            {Array.from({ length: 9 }, (_, k) => {
              const index = f.start + k
              const color = paint[index]
              const name = t('practice.painted.sticker', {
                face: t(faceLabel(f.id)),
                row: Math.floor(k / 3) + 1,
                col: (k % 3) + 1,
                color: color ? t(colorLabel(color)) : t('practice.painted.empty'),
              })
              return (
                <button
                  key={index}
                  type="button"
                  className={`ct-net-cell${color ? '' : ' ct-net-cell-empty'}`}
                  style={color ? { background: STICKER_COLORS[color] } : undefined}
                  aria-label={name}
                  disabled={isCenter(index)}
                  onClick={() => onChange(paintSticker(paint, index, selected))}
                />
              )
            })}
          </div>
        ))}
      </div>

      <ul className="ct-painter-counts">
        {PALETTE.map((c) => (
          <li key={c} className={counts[c] > 9 ? 'ct-field-error' : undefined}>
            {t('practice.painted.count', { color: t(colorLabel(c)), n: counts[c] })}
          </li>
        ))}
      </ul>

      <p role="status" className={invalid ? 'ct-field-error' : 'ct-field-hint'}>
        {status}
      </p>

      <div className="ct-actions">
        <button type="button" className="ct-btn ct-btn-secondary" onClick={() => {
            onChange(emptyPaint())
            setSession(initialSession())
          }}>
          {t('practice.painted.clear')}
        </button>
      </div>
        </>
      )}
    </div>
  )
}
