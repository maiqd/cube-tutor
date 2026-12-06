import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from 'zustand'
import { beginnerCurriculum } from '../../core/curriculum/beginner'
import type { Stage } from '../../core/curriculum/types'
import { progressStore, selectStageStatus } from '../state/progressStore'
import { useCurriculumText } from '../../i18n'

type Status = 'locked' | 'in-progress' | 'done'

const STATUS_LABEL: Record<Status, string> = { locked: 'Locked', 'in-progress': 'In progress', done: 'Done' }

const stages: Stage[] = [...beginnerCurriculum.stages].sort((a, b) => a.order - b.order)

function algorithmCount(n: number): string {
  if (n === 0) return 'No algorithms to memorize'
  return n === 1 ? '1 algorithm' : `${n} algorithms`
}

function NodeBody({ stage, status }: { stage: Stage; status: Status }) {
  const text = useCurriculumText()
  return (
    <>
      <span className="ct-node-title">{text.stages[stage.id].title}</span>
      <span className="ct-node-goal">{text.stages[stage.id].goal}</span>
      <span className="ct-node-meta">
        <span>{algorithmCount(stage.algorithms.length)}</span>
        <span className={`ct-status ct-status-${status}`}>{STATUS_LABEL[status]}</span>
      </span>
    </>
  )
}

export function Path({ store = progressStore }: { store?: typeof progressStore }) {
  // completedLessons is a stable reference between changes; derive statuses from it.
  const completedLessons = useStore(store, (s) => s.completedLessons)
  const statuses = useMemo(
    () => stages.map((st) => selectStageStatus({ completedLessons, soundOn: false }, beginnerCurriculum, st.id)),
    [completedLessons],
  )

  return (
    <section>
      <h1>Your learning path</h1>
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
    </section>
  )
}
