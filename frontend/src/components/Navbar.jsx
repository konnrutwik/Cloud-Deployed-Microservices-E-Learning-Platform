import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Navbar() {
  const { isAuthenticated, user, role, logoutUser } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()

  const dashboardPath = role === 'ADMIN' ? '/admin' : role === 'INSTRUCTOR' ? '/instructor' : '/student'

  const handleLogout = async () => {
    await logoutUser()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-canvas/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl font-display font-semibold tracking-tight">Lumen</span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
          <Link to="/courses" className="hover:text-brand-600">Courses</Link>
          {isAuthenticated && (
            <Link to={dashboardPath} className="hover:text-brand-600">Dashboard</Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <span className="text-sm text-ink/60">
                {user?.firstName} · <span className="uppercase text-xs tracking-wide">{role}</span>
              </span>
              <button onClick={handleLogout} className="btn-secondary">Sign out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">Sign in</Link>
              <Link to="/register" className="btn-primary">Get started</Link>
            </>
          )}
        </div>

        <button className="md:hidden" onClick={() => setMenuOpen((v) => !v)} aria-label="Toggle menu">
          <span className="block h-0.5 w-6 bg-ink mb-1.5"></span>
          <span className="block h-0.5 w-6 bg-ink mb-1.5"></span>
          <span className="block h-0.5 w-6 bg-ink"></span>
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-ink/10 px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm font-medium">
            <Link to="/courses" onClick={() => setMenuOpen(false)}>Courses</Link>
            {isAuthenticated ? (
              <>
                <Link to={dashboardPath} onClick={() => setMenuOpen(false)}>Dashboard</Link>
                <button onClick={handleLogout} className="text-left">Sign out</button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
                <Link to="/register" onClick={() => setMenuOpen(false)}>Get started</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
