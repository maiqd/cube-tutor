import { createHashRouter, RouterProvider, type RouteObject } from 'react-router-dom'
import { Layout, LessonPlaceholder } from './ui/Layout'
import { Home } from './ui/screens/Home'
import { NotFound } from './ui/screens/NotFound'
import { Path } from './ui/screens/Path'
import { Placeholder } from './ui/screens/Placeholder'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/path', element: <Path /> },
      { path: '/learn/:stageId', element: <LessonPlaceholder /> },
      { path: '/practice', element: <Placeholder title="Practice" /> },
      { path: '/library', element: <Placeholder title="Algorithm library" /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]

// Hash routing + vite base '/cube-tutor/' keep deep links working on GitHub Pages.
const router = createHashRouter(routes)

function App() {
  return <RouterProvider router={router} />
}

export default App
