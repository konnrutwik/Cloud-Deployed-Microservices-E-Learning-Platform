import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import Alert from '../../components/Alert.jsx'

export default function Register() {
  const { registerUser, loading } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', role: 'STUDENT',
  })
  const [error, setError] = useState('')

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const user = await registerUser(form)
      navigate(user.role === 'ADMIN' ? '/admin' : user.role === 'INSTRUCTOR' ? '/instructor' : '/student')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-6 py-20">
      <div>
        <h1 className="font-display text-3xl">Create your account</h1>
        <p className="mt-2 text-ink/60">Join as a student to learn, or an instructor to teach.</p>
      </div>

      <Alert type="error">{error}</Alert>

      <form onSubmit={handleSubmit} className="card flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="field-label" htmlFor="firstName">First name</label>
            <input id="firstName" name="firstName" required className="field-input" value={form.firstName} onChange={handleChange} />
          </div>
          <div>
            <label className="field-label" htmlFor="lastName">Last name</label>
            <input id="lastName" name="lastName" required className="field-input" value={form.lastName} onChange={handleChange} />
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required className="field-input" value={form.email} onChange={handleChange} />
        </div>
        <div>
          <label className="field-label" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={6} className="field-input" value={form.password} onChange={handleChange} />
          <p className="mt-1 text-xs text-ink/50">At least 6 characters.</p>
        </div>
        <div>
          <label className="field-label" htmlFor="role">I want to</label>
          <select id="role" name="role" className="field-input" value={form.role} onChange={handleChange}>
            <option value="STUDENT">Learn as a Student</option>
            <option value="INSTRUCTOR">Teach as an Instructor</option>
          </select>
        </div>
        <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-2.5">
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p className="text-center text-sm text-ink/60">
        Already have an account? <Link to="/login" className="font-medium text-brand-600 hover:underline">Sign in</Link>
      </p>
    </div>
  )
}
