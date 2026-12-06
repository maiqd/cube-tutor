import { useReducedMotion } from '../scene/reducedMotion'
import { useT } from '../../i18n'
import type { TourIllustration as Kind } from './tourSteps'

/** Small looping diagrams for the Practice tour. The loop is a CSS class, dropped under reduced motion. */
export function TourIllustration({ kind }: { kind: Kind }) {
  const t = useT()
  const reduced = useReducedMotion()
  const cls = `ct-tour-ill ct-tour-ill-${kind}${reduced ? '' : ' ct-tour-anim'}`
  return (
    <svg className={cls} viewBox="0 0 160 90" role="img" aria-label={t(`tour.illustration.${kind}`)}>
      {kind !== 'keyboard' && (
        <>
          <path className="ct-tour-cube" d="M80 14 L116 32 L116 68 L80 86 L44 68 L44 32 Z" />
          <path className="ct-tour-cube-edge" d="M80 14 L80 50 L116 68 M80 50 L44 68 M44 32 L80 50 L116 32" />
        </>
      )}
      {kind === 'orbit' && (
        <g className="ct-tour-pointer">
          <path className="ct-tour-trail" d="M18 20 Q 36 8 52 18" />
          <circle cx="18" cy="20" r="5" />
        </g>
      )}
      {kind === 'twist' && (
        <g className="ct-tour-pointer">
          <path className="ct-tour-trail" d="M58 44 L 100 60" />
          <circle cx="58" cy="44" r="5" />
        </g>
      )}
      {kind === 'keyboard' &&
        ['R', "U'", 'F2'].map((label, i) => (
          <g key={label} className="ct-tour-key" style={{ animationDelay: `${i * 0.5}s` }}>
            <rect x={14 + i * 50} y="24" width="42" height="42" rx="8" />
            <text x={35 + i * 50} y="52" textAnchor="middle">
              {label}
            </text>
          </g>
        ))}
    </svg>
  )
}
