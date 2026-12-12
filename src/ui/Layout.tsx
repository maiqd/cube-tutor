import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion, MotionConfig } from 'framer-motion'
import { useStore } from 'zustand'
import { useReducedMotion } from './scene/reducedMotion'
import { progressStore } from './state/progressStore'
import { Icon } from './icons'
import { themeStore, THEME_LABELS } from './state/themeStore'
import { themeCss } from './theme'
import { useT } from '../i18n'
import { LanguageSwitch } from './LanguageSwitch'
import { TourHost } from './tour/TourHost'
import { UpdatePrompt } from './UpdatePrompt'

export function Layout() {
  const t = useT()
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const lastPath = useRef(pathname)
  const reduced = useReducedMotion()
  const theme = useStore(themeStore, (s) => s.theme)
  const soundOn = useStore(progressStore, (s) => s.soundOn)

  // Focus management: a route change moves focus to the new screen, so keyboard and
  // screen-reader users start at its top instead of back in the nav. Skipped on first load.
  useEffect(() => {
    // Compare with the last path (not a first-render flag): StrictMode re-runs effects on mount.
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    mainRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [pathname])

  // Same live OS setting as the twist controller, so framer-motion and the cube always agree.
  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <div className="ct-app">
        <style>{themeCss}</style>
        <a className="ct-skip" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus() }}>
          {t('layout.skip')}
        </a>
        <header className="ct-header">
          <Link to="/" className="ct-brand">
            <span className="ct-brand-mark" aria-hidden="true">
              <i /><i /><i /><i />
            </span>
            Cube Tutor
          </Link>
          <nav className="ct-nav" aria-label={t('layout.nav.label')}>
            <NavLink to="/" end>{t('layout.nav.home')}</NavLink>
            <NavLink to="/path" data-tour="nav-path">{t('layout.nav.path')}</NavLink>
            <NavLink to="/practice" data-tour="nav-practice">{t('layout.nav.practice')}</NavLink>
            <NavLink to="/library" data-tour="nav-library">{t('layout.nav.library')}</NavLink>
          </nav>
          <div className="ct-tools">
            <button
              type="button"
              className="ct-toggle"
              aria-label={t('layout.theme.switch', { theme: THEME_LABELS[theme] })}
              onClick={() => themeStore.getState().toggleTheme()}>
              {t('layout.theme.button', { theme: THEME_LABELS[theme] })}
            </button>
            <button type="button" className="ct-toggle" aria-pressed={soundOn} onClick={() => progressStore.getState().toggleSound()}>
              <Icon name={soundOn ? 'sound' : 'mute'} />
              {t('layout.sound')} <span aria-hidden="true">{soundOn ? t('layout.sound.on') : t('layout.sound.off')}</span>
            </button>
            <LanguageSwitch />
          </div>
        </header>
        <UpdatePrompt />
        <TourHost />
        <main id="main" ref={mainRef} tabIndex={-1} className="ct-main">
          {/* The fade-and-rise on a route change tells the learner a new screen has arrived. */}
          <motion.div
            key={pathname}
            className="ct-page"
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  )
}
