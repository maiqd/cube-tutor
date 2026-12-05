import { NavLink, Outlet, useParams } from 'react-router-dom'
import { themeCss } from './theme'

export function Layout() {
  return (
    <div className="ct-app">
      <style>{themeCss}</style>
      <nav className="ct-nav" aria-label="Main">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/path">Path</NavLink>
        <NavLink to="/practice">Practice</NavLink>
        <NavLink to="/library">Library</NavLink>
      </nav>
      <main className="ct-main">
        <Outlet />
      </main>
    </div>
  )
}

export function LessonPlaceholder() {
  const { stageId } = useParams()
  return (
    <section>
      <h1>Lesson: {stageId}</h1>
      <p>This screen is coming soon.</p>
    </section>
  )
}
