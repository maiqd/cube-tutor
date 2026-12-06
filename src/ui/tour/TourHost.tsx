import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useStore } from 'zustand'
import { localeStore } from '../../i18n/locale'
import { tourStore, type TourId } from '../state/tourStore'
import { TourCard } from './TourCard'

const START_DELAY_MS = 400

const ROUTE_TOUR: Record<string, TourId> = { '/': 'home', '/practice': 'practice' }

/** Auto-starts the first-run tour for the current route and owns the card. */
export function TourHost() {
  const { pathname } = useLocation()
  const locale = useStore(localeStore, (s) => s.locale)

  useEffect(() => {
    const id = ROUTE_TOUR[pathname]
    if (!id || locale === null) return
    const timer = setTimeout(() => {
      const { seen, active, start } = tourStore.getState()
      if (!seen[id] && active === null) start(id)
    }, START_DELAY_MS)
    return () => clearTimeout(timer)
  }, [pathname, locale])

  // Leaving the screen a tour belongs to ends it (marked seen: no nagging).
  useEffect(() => {
    return () => {
      if (tourStore.getState().active !== null) tourStore.getState().close()
    }
  }, [pathname])

  return <TourCard />
}
