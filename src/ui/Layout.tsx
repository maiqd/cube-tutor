import { NavLink, Outlet } from 'react-router-dom'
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
