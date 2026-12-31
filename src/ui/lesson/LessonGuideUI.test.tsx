import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { localeStore } from '../../i18n/locale'
import { AlgorithmBeats } from './AlgorithmBeats'
import { FrontFaceToggle } from './FrontFaceToggle'
import { LessonCaseBar } from './LessonCaseBar'
import { lessonGuideFor } from './lessonGuide'
import { LessonGuideSteps } from './LessonGuideSteps'

beforeEach(() => {
  localeStore.getState().setLocale('en')
})

describe('FrontFaceToggle', () => {
  it('shows current Front & Right face colors and calls onRotate when clicked', () => {
    const onRotate = vi.fn()
    render(<FrontFaceToggle frontRot={0} onRotate={onRotate} />)
    expect(screen.getByText(/Front \(F\): Green · Right \(R\): Orange/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Rotate Front/i }))
    expect(onRotate).toHaveBeenCalledTimes(1)
  })
})

describe('LessonCaseBar', () => {
  it('marks active case pill with aria-pressed, shows its note, and fires onSelectCase', () => {
    const guide = lessonGuideFor('first-layer-right-hook')!
    const onSelectCase = vi.fn()
    render(<LessonCaseBar cases={guide.cases!} activeCaseId="fl-3x" onSelectCase={onSelectCase} />)
    expect(screen.getByRole('button', { name: 'White up (3×)' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'White right (1×)' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText(/repeat Right hook 3 times/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Stuck at bottom' }))
    expect(onSelectCase).toHaveBeenCalledWith('fl-stuck')
  })
})

describe('LessonGuideSteps', () => {
  it('renders numbered steps with clickable spotlight chips and conditional Clear highlight button', () => {
    const guide = lessonGuideFor('second-layer-right')!
    const onToggle = vi.fn()
    const onClear = vi.fn()
    const { rerender } = render(
      <LessonGuideSteps guide={guide} activeSpotlight={null} onToggleSpotlight={onToggle} onClearSpotlight={onClear} />,
    )
    expect(screen.queryByRole('button', { name: 'Clear highlight' })).toBeNull()
    const chip = screen.getByRole('button', { name: /top edge with no yellow/i })
    expect(chip).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(chip)
    expect(onToggle).toHaveBeenCalledWith('edge')

    rerender(
      <LessonGuideSteps guide={guide} activeSpotlight="edge" onToggleSpotlight={onToggle} onClearSpotlight={onClear} />,
    )
    expect(screen.getByRole('button', { name: /top edge with no yellow/i })).toHaveAttribute('aria-pressed', 'true')
    const clearBtn = screen.getByRole('button', { name: 'Clear highlight' })
    fireEvent.click(clearBtn)
    expect(onClear).toHaveBeenCalledTimes(1)
  })
})

describe('AlgorithmBeats', () => {
  it('renders beat cards with moves/title/desc, active aria-current, repeat badge, and click handler', () => {
    const beats = lessonGuideFor('first-layer-right-hook')!.beats!['right-hook']
    const onSelectBeat = vi.fn()
    render(
      <AlgorithmBeats
        beats={beats}
        activeBeatIndex={1}
        repeatInfo={{ current: 2, total: 3 }}
        onSelectBeat={onSelectBeat}
      />,
    )
    expect(screen.getByText('Repeat 2 of 3')).toBeInTheDocument()
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(4)
    expect(buttons[1]).toHaveAttribute('aria-current', 'step')
    expect(buttons[0]).not.toHaveAttribute('aria-current')
    fireEvent.click(buttons[2])
    expect(onSelectBeat).toHaveBeenCalledWith(2)
  })
})
