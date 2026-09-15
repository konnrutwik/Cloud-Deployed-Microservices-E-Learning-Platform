import React, { useEffect, useState } from 'react'
import * as authApi from '../../services/authApi'
import Spinner from '../../components/Spinner.jsx'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authApi.getAllUsers().then(({ data }) => setUsers(data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  const filtered = roleFilter === 'ALL' ? users : users.filter((u) => u.role === roleFilter)

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-3xl">Users</h1>
      <p className="mt-2 text-ink/60">{users.length} accounts on the platform.</p>

      <div className="mt-6 flex gap-2">
        {['ALL', 'STUDENT', 'INSTRUCTOR', 'ADMIN'].map((r) => (
          <button
            key={r}
            onClick={() => setRoleFilter(r)}
            className={`rounded-full px-3 py-1.5 text-sm ${roleFilter === r ? 'bg-brand-600 text-white' : 'bg-ink/5 text-ink/70'}`}
          >
            {r === 'ALL' ? 'All' : r.charAt(0) + r.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border border-ink/10">
        <table className="w-full text-sm">
          <thead className="bg-ink/5 text-left text-xs uppercase tracking-wide text-ink/50">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => (
              <tr key={u.id} className="border-t border-ink/10">
                <td className="px-4 py-3 font-medium">{u.firstName} {u.lastName}</td>
                <td className="px-4 py-3 text-ink/70">{u.email}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700">{u.role}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${u.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {u.enabled ? 'Active' : 'Disabled'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
