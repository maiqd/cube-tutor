/**
 * English source dictionary. Keys are the `MessageKey` type; `vi.ts` must define
 * every key here with the same `{placeholder}` names. Values are plain strings
 * (no markup): split a sentence into several keys when it needs a link or bold.
 */
export const en = {
  'app.name': 'Cube Tutor',
  'locale.en': 'English',
  'locale.vi': 'Vietnamese',
  'common.next': 'Next',
  'common.back': 'Back',
} as const
