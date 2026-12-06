import { useSyncExternalStore } from 'react'
import { useT } from '../i18n'
import { Icon } from './icons'
import { SPEEDS, type Playback } from './practice/playback'

interface PlayerBarProps {
  playback: Playback
  /** Reduced motion: moves apply instantly, so a speed control would do nothing. */
  reducedMotion: boolean
  /** Label of the main play button (defaults to "Play"). */
  playLabel?: string
  /** Extra buttons (e.g. "Step", "Start over") rendered after the standard controls. */
  children?: React.ReactNode
}

/**
 * Shared transport for watching moves: Play/Pause, single-move back/forward and speed.
 * Reads its state from the Playback; owns none.
 */
export function PlayerBar({ playback, reducedMotion, playLabel, children }: PlayerBarProps) {
  const t = useT()
  const snap = useSyncExternalStore(playback.subscribe, playback.getSnapshot)
  const finished = snap.status === 'finished'
  const atStart = snap.done === 0 && snap.status !== 'finished'
  return (
    <div className="ct-actions ct-player" role="group" aria-label={t('player.label')}>
      <button type="button" className="ct-btn ct-btn-secondary" disabled={atStart} onClick={() => playback.stepBack()}>
        <Icon name="left" />
        {t('player.prevMove')}
      </button>
      {snap.status === 'playing' ? (
        <button type="button" className="ct-btn" onClick={() => playback.pause()}>
          <Icon name="pause" />
          {t('player.pause')}
        </button>
      ) : (
        <button type="button" className="ct-btn" disabled={finished} onClick={() => playback.play()}>
          <Icon name="play" />
          {playLabel ?? t('player.play')}
        </button>
      )}
      <button type="button" className="ct-btn ct-btn-secondary" disabled={finished} onClick={() => playback.stepMove()}>
        {t('player.nextMove')}
        <Icon name="right" />
      </button>
      {!reducedMotion && (
        <label className="ct-speed">
          {t('player.speed')}
          <select className="ct-select" value={snap.speed} onChange={(e) => playback.setSpeed(Number(e.target.value))}>
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}x
              </option>
            ))}
          </select>
        </label>
      )}
      {children}
    </div>
  )
}
