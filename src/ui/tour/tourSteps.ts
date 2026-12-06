import type { MessageKey } from '../../i18n'
import type { TourId } from '../state/tourStore'

export type TourIllustration = 'orbit' | 'twist' | 'keyboard'

export interface TourStep {
  id: string
  /** Value of the `data-tour` attribute on the element this step points at. */
  target?: string
  illustration?: TourIllustration
  titleKey: MessageKey
  bodyKey: MessageKey
}

function step(id: string, target: string, illustration?: TourIllustration): TourStep {
  return {
    id,
    target,
    illustration,
    titleKey: `tour.${id}.title` as MessageKey,
    bodyKey: `tour.${id}.body` as MessageKey,
  }
}

export const TOUR_STEPS: Record<TourId, readonly TourStep[]> = {
  home: [
    step('home-welcome', 'hero'),
    step('home-path', 'nav-path'),
    step('home-practice', 'nav-practice'),
    step('home-library', 'nav-library'),
  ],
  practice: [
    step('practice-orbit', 'cube', 'orbit'),
    step('practice-twist', 'cube', 'twist'),
    step('practice-keys', 'cube', 'keyboard'),
    step('practice-modes', 'practice-modes'),
  ],
}
