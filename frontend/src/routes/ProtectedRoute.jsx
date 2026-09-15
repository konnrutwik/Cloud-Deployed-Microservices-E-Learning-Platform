import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

/**
 * Guards a route behind authentication, and optionally a set of allowed roles.
 * Unauthenticated users are redirected to /login (with the intended
 * destination preserved). Authenticated users with the wrong role are
 * redirected to a role-appropriate landing page instead of the requested one.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, role } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const fallback = role === 'ADMIN' ? '/admin' : role === 'INSTRUCTOR' ? '/instructor' : '/student'
    return <Navigate to={fallback} replace />
  }

  return children
}
