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
  /** Called just before any control acts (lets a host make this player the active one). */
  onInteract?: () => void
  /** If given, Play on a finished playback calls this (e.g. to build a fresh one) instead of being disabled. */
  onReplay?: () => void
  /** Extra buttons (e.g. "Step", "Start over") rendered after the standard controls. */
  children?: React.ReactNode
}

/**
 * Shared transport for watching moves: Play/Pause, single-move back/forward and speed.
 * Reads its state from the Playback; owns none.
 */
export function PlayerBar({ playback, reducedMotion, playLabel, onInteract, onReplay, children }: PlayerBarProps) {
  const t = useT()
  const snap = useSyncExternalStore(playback.subscribe, playback.getSnapshot)
  const finished = snap.status === 'finished'
  const act = (fn: () => void) => () => {
    onInteract?.()
    fn()
  }
  const atStart = snap.done === 0 && snap.status !== 'finished'
  return (
    <div className="ct-actions ct-player" role="group" aria-label={t('player.label')}>
      <button type="button" className="ct-btn ct-btn-secondary" disabled={atStart} onClick={act(() => playback.stepBack())}>
        <Icon name="left" />
        {t('player.prevMove')}
      </button>
      {snap.status === 'playing' ? (
        <button type="button" className="ct-btn" onClick={act(() => playback.pause())}>
          <Icon name="pause" />
          {t('player.pause')}
        </button>
      ) : (
        <button type="button" className="ct-btn" disabled={finished && !onReplay} onClick={act(() => (finished && onReplay ? onReplay() : playback.play()))}>
          <Icon name="play" />
          {playLabel ?? t('player.play')}
        </button>
      )}
      <button type="button" className="ct-btn ct-btn-secondary" disabled={finished} onClick={act(() => playback.stepMove())}>
        {t('player.nextMove')}
        <Icon name="right" />
      </button>
      {!reducedMotion && (
        <label className="ct-speed">
          {t('player.speed')}
          <select className="ct-select" value={snap.speed} onChange={(e) => {
              onInteract?.()
              playback.setSpeed(Number(e.target.value))
            }}>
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
