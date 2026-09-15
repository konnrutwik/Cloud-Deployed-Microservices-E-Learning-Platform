import React, { useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import * as authApi from '../../services/authApi'
import Alert from '../../components/Alert.jsx'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({ firstName: user?.firstName || '', lastName: user?.lastName || '' })
  const [message, setMessage] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })
    try {
      const { data } = await authApi.updateProfile(form)
      updateUser(data)
      setMessage({ type: 'success', text: 'Profile updated.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not update your profile.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-14">
      <h1 className="font-display text-3xl">My profile</h1>
      <p className="mt-2 text-ink/60">Update your personal information.</p>

      <Alert type={message.type}>{message.text}</Alert>

      <form onSubmit={handleSubmit} className="card mt-6 flex flex-col gap-4">
        <div>
          <label className="field-label">Email</label>
          <input className="field-input bg-ink/5" value={user?.email || ''} disabled />
        </div>
        <div>
          <label className="field-label">Role</label>
          <input className="field-input bg-ink/5" value={user?.role || ''} disabled />
        </div>
        <div>
          <label className="field-label" htmlFor="firstName">First name</label>
          <input id="firstName" name="firstName" className="field-input" value={form.firstName} onChange={handleChange} required />
        </div>
        <div>
          <label className="field-label" htmlFor="lastName">Last name</label>
          <input id="lastName" name="lastName" className="field-input" value={form.lastName} onChange={handleChange} required />
        </div>
        <button type="submit" disabled={saving} className="btn-primary mt-2">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  )
}
