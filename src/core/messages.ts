/**
 * Message ids emitted by the core instead of English sentences. The UI turns a
 * `Msg` into text with `tm(t, msg)` (src/i18n); the dictionaries define one entry per id.
 */
const STAGE_IDS = ['cross', 'first-layer', 'second-layer', 'yellow-cross', 'orient-corners', 'permute-corners'] as const
const CELEBRATION_STAGE_IDS = ['cross', 'first-layer', 'second-layer', 'yellow-cross', 'orient-corners'] as const

type StageId = (typeof STAGE_IDS)[number]
type CelebrationStageId = (typeof CELEBRATION_STAGE_IDS)[number]

export const CORE_MESSAGE_IDS = [
  'validate.stickerCount',
  'validate.colorCount',
  'validate.centers',
  'validate.cornerColors',
  'validate.edgeColors',
  'validate.cornerTwist',
  'validate.edgeFlip',
  'validate.swap',
  'notation.invalid',
  'practice.error.badToken',
  'practice.error.empty',
  'practice.error.twistFirst',
  'practice.error.paintFirst',
  'solver.goal.cross',
  'solver.goal.first-layer',
  'solver.goal.second-layer',
  'solver.goal.yellow-cross',
  'solver.goal.orient-corners',
  'solver.goal.permute-corners',
  'solver.note.cross',
  'solver.note.first-layer',
  'solver.note.second-layer',
  'solver.note.yellow-cross',
  'solver.note.orient-corners',
  'solver.note.permute-corners',
  'solver.note.cross.done',
  'solver.note.first-layer.done',
  'solver.note.second-layer.done',
  'solver.note.yellow-cross.done',
  'solver.note.orient-corners.done',
  'solver.note.permute-corners.done',
  'celebration.cross',
  'celebration.first-layer',
  'celebration.second-layer',
  'celebration.yellow-cross',
  'celebration.orient-corners',
] as const

export type CoreMessageId = (typeof CORE_MESSAGE_IDS)[number]

// Compile-time guards: the per-stage id families above must stay in step with the stage lists.
type _StageIds = `solver.goal.${StageId}` | `solver.note.${StageId}` | `solver.note.${StageId}.done`
type _CelebrationIds = `celebration.${CelebrationStageId}`
const _check: (_StageIds | _CelebrationIds) extends CoreMessageId ? true : never = true
void _check

export type Msg = { id: CoreMessageId; params?: Record<string, string | number> }

export function msg(id: CoreMessageId, params?: Record<string, string | number>): Msg {
  return params ? { id, params } : { id }
}
