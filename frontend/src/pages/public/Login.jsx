import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import Alert from '../../components/Alert.jsx'

export default function Login() {
  const { loginUser, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const user = await loginUser(form.email, form.password)
      const redirectTo = location.state?.from?.pathname
      if (redirectTo) {
        navigate(redirectTo)
      } else {
        navigate(user.role === 'ADMIN' ? '/admin' : user.role === 'INSTRUCTOR' ? '/instructor' : '/student')
      }
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-6 py-20">
      <div>
        <h1 className="font-display text-3xl">Welcome back</h1>
        <p className="mt-2 text-ink/60">Sign in to continue learning or teaching on Lumen.</p>
      </div>

      <Alert type="error">{error}</Alert>

      <form onSubmit={handleSubmit} className="card flex flex-col gap-4">
        <div>
          <label className="field-label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="field-input"
                 value={form.email} onChange={handleChange} placeholder="you@example.com" />
        </div>
        <div>
          <label className="field-label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required className="field-input"
                 value={form.password} onChange={handleChange} placeholder="••••••••" />
        </div>
        <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-2.5">
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="text-center text-sm text-ink/60">
        New to Lumen? <Link to="/register" className="font-medium text-brand-600 hover:underline">Create an account</Link>
      </p>

      <div className="card bg-ink/[0.03] text-xs text-ink/50">
        <p className="font-medium text-ink/70">Demo accounts (password: Demo@1234)</p>
        <p className="mt-1">admin@demo.com · instructor@demo.com · student@demo.com</p>
      </div>
    </div>
  )
}
