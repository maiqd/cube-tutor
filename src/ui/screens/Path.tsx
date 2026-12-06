import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Stage } from '../../core/curriculum/types'
import { StickerDiagram } from '../StickerDiagram'
import { stageDiagram } from '../path/stageDiagrams'
import { progressStore, selectStageStatus } from '../state/progressStore'
import { useCurriculumText, useT, type MessageKey, type TFunction } from '../../i18n'

type Status = 'locked' | 'in-progress' | 'done'

const STATUS_LABEL: Record<Status, MessageKey> = { locked: 'status.locked', 'in-progress': 'status.inProgress', done: 'status.done' }

const stages: Stage[] = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)

function algorithmCount(t: TFunction, n: number): string {
  if (n === 0) return t('path.algorithms.none')
  return n === 1 ? t('path.algorithms.one') : t('path.algorithms.many', { n })
}

function NodeBody({ stage, status }: { stage: Stage; status: Status }) {
  const text = useCurriculumText()
  const t = useT()
  const diagram = stageDiagram(stage.id)
  return (
    <>
      {diagram && <StickerDiagram className="ct-node-diagram" state={diagram.state} showFaceLetters={diagram.showFaceLetters} />}
      <span className="ct-node-text">
        <span className="ct-node-title">{text.stages[stage.id].title}</span>
        <span className="ct-node-goal">{text.stages[stage.id].goal}</span>
        <span className="ct-node-meta">
          <span>{algorithmCount(t, stage.algorithms.length)}</span>
          <span className={`ct-status ct-status-${status}`}>{t(STATUS_LABEL[status])}</span>
        </span>
      </span>
    </>
  )
}

export function Path({ store = progressStore }: { store?: typeof progressStore }) {
  const t = useT()
  // completedLessons is a stable reference between changes; derive statuses from it.
  const completedLessons = useStore(store, (s) => s.completedLessons)
  const statuses = useMemo(
    () => stages.map((st) => selectStageStatus({ completedLessons, soundOn: false }, beginnerCurriculum, st.id)),
    [completedLessons],
  )

  const [confirming, setConfirming] = useState(false)

  return (
    <section>
      <h1>{t('path.title')}</h1>
      <ol className="ct-path">
        {stages.map((stage, i) => {
          const status = statuses[i]
          return (
            <li key={stage.id} className="ct-node-item">
              {status === 'locked' ? (
                // Locked nodes are plain, non-focusable blocks: no link, no handler, nothing to activate.
                <div className="ct-node ct-node-locked" aria-disabled="true">
                  <NodeBody stage={stage} status={status} />
                </div>
              ) : (
                <Link className={`ct-node ct-node-${status}`} to={`/learn/${stage.id}`}>
                  <NodeBody stage={stage} status={status} />
                </Link>
              )}
            </li>
          )
        })}
      </ol>
      {completedLessons.length > 0 && (
        <div className="ct-reset">
          {confirming ? (
            <div role="alertdialog" aria-label={t('path.resetButton')} className="ct-reset-confirm">
              <p>{t('path.resetConfirm')}</p>
              <div className="ct-actions">
                <button
                  type="button"
                  className="ct-btn"
                  onClick={() => {
                    store.getState().resetProgress()
                    setConfirming(false)
                  }}>
                  {t('path.resetYes')}
                </button>
                <button type="button" className="ct-btn ct-btn-secondary" autoFocus onClick={() => setConfirming(false)}>
                  {t('path.resetNo')}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="ct-btn ct-btn-secondary" onClick={() => setConfirming(true)}>
              {t('path.resetButton')}
            </button>
          )}
        </div>
      )}
    </section>
  )
}
