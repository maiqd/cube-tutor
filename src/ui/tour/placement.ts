export interface Box {
  top: number
  left: number
  width: number
  height: number
}

export interface CardSize {
  w: number
  h: number
  /** Height the illustration adds (including its margin); removed in compact mode. */
  illH: number
}

export interface Placement {
  /** Inline position; absent keys are left to the CSS class. */
  style: { top?: number; left?: number; right?: number }
  /** Drop the illustration and narrow the card so it fits. */
  compact: boolean
}

const MARGIN = 12
const GAP = 6 + MARGIN
const SIDE = 24
/** The cube is drawn at the centre of its scene; keep the card this far from the centre. */
const CUBE_HALF = 160
const COMPACT_W = 280

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))

/**
 * Where to put the card next to a highlighted target without covering what it explains or leaving the
 * viewport. Tries below, above, then beside the cube at full size; then the same compactly; finally the
 * roomier of above/below, compact and clamped into the viewport.
 */
export function placeCard(box: Box, vw: number, vh: number, card: CardSize): Placement {
  const centerX = box.left + box.width / 2
  const attempts = (w: number, h: number, compact: boolean): Placement | null => {
    const left = clamp(box.left, MARGIN, vw - w - MARGIN)
    const below = box.top + box.height + GAP
    if (below + h + MARGIN <= vh) return { style: { top: below, left }, compact }
    const above = box.top - GAP - h
    if (above >= MARGIN) return { style: { top: above, left }, compact }
    const midTop = clamp((vh - h) / 2, MARGIN, Math.max(MARGIN, vh - h - MARGIN))
    if (centerX + CUBE_HALF <= vw - SIDE - w) return { style: { top: midTop, right: SIDE }, compact }
    if (centerX - CUBE_HALF >= SIDE + w) return { style: { top: midTop, left: SIDE }, compact }
    return null
  }
  const full = attempts(card.w, card.h, false)
  if (full) return full
  const ch = card.h - card.illH
  const small = attempts(Math.min(card.w, COMPACT_W), ch, true)
  if (small) return small
  const left = clamp(box.left, MARGIN, vw - COMPACT_W - MARGIN)
  const roomBelow = vh - (box.top + box.height)
  const top = roomBelow >= box.top ? box.top + box.height + GAP : box.top - GAP - ch
  return { style: { top: clamp(top, MARGIN, Math.max(MARGIN, vh - ch - MARGIN)), left }, compact: true }
}
