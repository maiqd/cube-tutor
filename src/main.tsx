import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { installSoundUnlock } from './ui/sound'
import { bindThemeToDocument } from './ui/state/themeStore'
import { bindLocaleToDocument } from './i18n/locale'

bindThemeToDocument()
bindLocaleToDocument()
installSoundUnlock()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
