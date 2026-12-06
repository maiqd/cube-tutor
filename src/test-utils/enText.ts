import { methods } from '../core/registry'
import type { CurriculumText } from '../core/curriculum/types'

/** English curriculum text, so UI tests keep asserting on the English copy. */
export const enText: CurriculumText = methods.get('beginner')!.text.en
