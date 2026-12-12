import { useEffect, useRef, useState } from 'react'
import type { Paint } from '../../core/cube/paint'
import { classifyFace, SCAN_FACES, type ColorSample } from '../../core/cube/scan'
import type { Sticker } from '../../core/cube/types'
import { useT, type MessageKey } from '../../i18n'
import { STICKER_COLORS } from '../scene/cubeGeometry'
import { sampleFrame } from './sampleFrame'
import { accept, back, canAccept, retake, shutter, skip, type ScanSession } from './scanSession'

export const CameraError = { Denied: 'denied', Unavailable: 'unavailable' } as const
export type CameraErrorKind = (typeof CameraError)[keyof typeof CameraError]

const colorLabel = (id: Sticker): MessageKey => `practice.painted.color.${id}`
const faceLabel = (id: (typeof SCAN_FACES)[number]['face']): MessageKey => `practice.painted.face.${id}`

function errorKind(error: unknown): CameraErrorKind {
  if (typeof error === 'object' && error !== null && 'name' in error && error.name === 'NotAllowedError') return CameraError.Denied
  return CameraError.Unavailable
}

function cueKey(face: (typeof SCAN_FACES)[number]['face']): MessageKey {
  if (face === 'U') return 'practice.scan.cue.U'
  if (face === 'D') return 'practice.scan.cue.D'
  return 'practice.scan.cue.side'
}

export function FaceScan({
  paint,
  session,
  onSession,
  onPaint,
  onClose,
  onError,
  grabSamples,
}: {
  paint: Paint
  session: ScanSession
  onSession(next: ScanSession): void
  onPaint(next: Paint): void
  onClose(): void
  onError(kind: CameraErrorKind): void
  grabSamples?: () => ColorSample[] | null
}) {
  const t = useT()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(grabSamples !== undefined)
  const face = SCAN_FACES[session.faceIndex]
  const pending = session.pending

  useEffect(() => {
    if (grabSamples) return
    const media = navigator.mediaDevices?.getUserMedia
    if (!media) {
      onError(CameraError.Unavailable)
      return
    }
    let stream: MediaStream | undefined
    let cancelled = false
    media
      .call(navigator.mediaDevices, { video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then((next) => {
        if (cancelled) {
          next.getTracks().forEach((track) => track.stop())
          return
        }
        stream = next
        if (videoRef.current) videoRef.current.srcObject = next
      })
      .catch((error: unknown) => {
        if (!cancelled) onError(errorKind(error))
      })
    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [grabSamples, onError])

  const markReady = () => {
    if (videoRef.current && videoRef.current.videoWidth > 0) setReady(true)
  }

  const readFrame = (): ColorSample[] | null => {
    if (grabSamples) return grabSamples()
    const video = videoRef.current
    if (!video || video.videoWidth === 0) return null
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.drawImage(video, 0, 0)
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const rect = video.getBoundingClientRect()
    const side = Math.min(rect.width, rect.height) * 0.8
    return sampleFrame(
      { data: image.data, width: image.width, height: image.height },
      rect.width,
      rect.height,
      { x: (rect.width - side) / 2, y: (rect.height - side) / 2, size: side },
    )
  }

  const takePhoto = () => {
    if (session.pending) return
    const samples = readFrame()
    if (!samples) return
    onSession(shutter(session, classifyFace(samples, face.center, session.observed), samples[4].rgb))
  }

  const acceptPhoto = () => {
    const step = accept(session, paint)
    if (step.paint !== paint) onPaint(step.paint)
    onSession(step.session)
    if (step.done) onClose()
  }

  const skipFace = () => {
    const step = skip(session, paint)
    onSession(step.session)
    if (step.done) onClose()
  }

  return (
    <div className="ct-scan">
      <p>{t('practice.scan.progress', { n: session.faceIndex + 1, face: t(faceLabel(face.face)) })}</p>
      <div className="ct-scan-dots" aria-hidden="true">
        {SCAN_FACES.map((entry, index) => (
          <span key={entry.face} className={index === session.faceIndex ? 'ct-scan-dot ct-scan-dot-on' : 'ct-scan-dot'} />
        ))}
      </div>
      <p>{t(cueKey(face.face))}</p>
      {grabSamples ? null : (
        <div className="ct-scan-stage">
          <video ref={videoRef} muted autoPlay playsInline aria-hidden="true" onLoadedData={markReady} />
          <div className="ct-scan-guide" />
        </div>
      )}
      {pending ? (
        <>
          <div className="ct-scan-grid">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((cell) => {
              const color = cell === 4 ? face.center : pending.classification.stickers[cell < 4 ? cell : cell - 1]
              const name = t('practice.scan.cell', { color: color ? t(colorLabel(color)) : t('practice.painted.empty') })
              return (
                <div
                  key={cell}
                  role="img"
                  aria-label={name}
                  className={color ? 'ct-scan-cell' : 'ct-scan-cell ct-net-cell-empty'}
                  style={color ? { background: STICKER_COLORS[color] } : undefined}
                />
              )
            })}
          </div>
          {!pending.classification.centerOk ? <p role="status">{t('practice.scan.wrongFace')}</p> : null}
          {pending.classification.centerOk && pending.classification.stickers.every((sticker) => sticker === null) ? (
            <p role="status">{t('practice.scan.unreadable')}</p>
          ) : null}
        </>
      ) : null}
      <div className="ct-actions">
        <button type="button" className="ct-btn" onClick={takePhoto} disabled={!ready || pending !== null}>
          {t('practice.scan.shutter')}
        </button>
        <button type="button" className="ct-btn ct-btn-secondary" onClick={() => onSession(retake(session))} disabled={!pending}>
          {t('practice.scan.retake')}
        </button>
        <button type="button" className="ct-btn" onClick={acceptPhoto} disabled={!canAccept(session)}>
          {t('practice.scan.accept')}
        </button>
        <button type="button" className="ct-btn ct-btn-secondary" onClick={skipFace}>
          {t('practice.scan.skip')}
        </button>
        <button type="button" className="ct-btn ct-btn-secondary" onClick={() => onSession(back(session))} disabled={session.faceIndex === 0}>
          {t('practice.scan.back')}
        </button>
      </div>
    </div>
  )
}
