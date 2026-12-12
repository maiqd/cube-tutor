import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// Vietnamese-capable fonts, used only under html[lang='vi'] (see theme.ts); the browser fetches a subset only when it is needed.
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/baloo-2/600.css'
import '@fontsource/baloo-2/700.css'
import '@fontsource/baloo-2/800.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/barlow-condensed/800.css'
import App from './App.tsx'
import { installSoundUnlock } from './ui/sound'
import { bindThemeToDocument } from './ui/state/themeStore'
import { bindLocaleToDocument } from './i18n/locale'
import { bootServiceWorker } from './ui/pwa'

bindThemeToDocument()
bindLocaleToDocument()
installSoundUnlock()
bootServiceWorker(import.meta.env.PROD, () => import('virtual:pwa-register'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
