import { createHashRouter, RouterProvider, type RouteObject } from 'react-router-dom'
import { useStore } from 'zustand'
import { localeStore } from './i18n/locale'
import { LanguageChooser } from './ui/LanguageChooser'
import { Layout } from './ui/Layout'
import { Home } from './ui/screens/Home'
import { Lesson } from './ui/screens/Lesson'
import { Library } from './ui/screens/Library'
import { NotFound } from './ui/screens/NotFound'
import { Path } from './ui/screens/Path'
import { Practice } from './ui/screens/Practice'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/path', element: <Path /> },
      { path: '/learn/:stageId', element: <Lesson /> },
      { path: '/practice', element: <Practice /> },
      { path: '/library', element: <Library /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]

// Hash routing + vite base '/cube-tutor/' keep deep links working on GitHub Pages.
const router = createHashRouter(routes)

function App() {
  const locale = useStore(localeStore, (s) => s.locale)
  // First visit: ask before showing anything. The hash stays in the URL, so choosing lands on the deep link.
  if (locale === null) return <LanguageChooser />
  return <RouterProvider router={router} />
}

export default App
