import type { Paint } from '../../core/cube/paint'
import { applyFaceScan, SCAN_FACES, type FaceClassification, type ObservedCenter, type Rgb } from '../../core/cube/scan'

export interface PendingRead {
  readonly classification: FaceClassification
  readonly centerSample: Rgb
}

export interface ScanSession {
  readonly faceIndex: number
  readonly observed: readonly ObservedCenter[]
  readonly pending: PendingRead | null
}

export interface ScanStep {
  readonly session: ScanSession
  readonly paint: Paint
  readonly done: boolean
}

const LAST = SCAN_FACES.length - 1

export function initialSession(): ScanSession {
  return { faceIndex: 0, observed: [], pending: null }
}

export function canAccept(session: ScanSession): boolean {
  const pending = session.pending
  if (!pending?.classification.centerOk) return false
  return pending.classification.stickers.some((sticker) => sticker !== null)
}

function remember(observed: readonly ObservedCenter[], next: ObservedCenter): ObservedCenter[] {
  return [...observed.filter((entry) => entry.color !== next.color), next]
}

export function shutter(session: ScanSession, classification: FaceClassification, centerSample: Rgb): ScanSession {
  if (session.pending) return session
  return { ...session, pending: { classification, centerSample } }
}

export function retake(session: ScanSession): ScanSession {
  if (!session.pending) return session
  return { ...session, pending: null }
}

export function accept(session: ScanSession, paint: Paint): ScanStep {
  if (!canAccept(session) || !session.pending) return { session, paint, done: false }
  const face = SCAN_FACES[session.faceIndex]
  const nextPaint = applyFaceScan(paint, face.face, session.pending.classification.stickers)
  const observed = remember(session.observed, { color: face.center, sample: session.pending.centerSample })
  const done = session.faceIndex === LAST
  return {
    paint: nextPaint,
    done,
    session: { faceIndex: done ? session.faceIndex : session.faceIndex + 1, observed, pending: null },
  }
}

export function skip(session: ScanSession, paint: Paint): ScanStep {
  const done = session.faceIndex === LAST
  return {
    paint,
    done,
    session: { ...session, faceIndex: done ? session.faceIndex : session.faceIndex + 1, pending: null },
  }
}

export function back(session: ScanSession): ScanSession {
  if (session.faceIndex === 0) return session
  return { ...session, faceIndex: session.faceIndex - 1, pending: null }
}

export function closeSession(session: ScanSession): ScanSession {
  return { ...session, faceIndex: 0, pending: null }
}