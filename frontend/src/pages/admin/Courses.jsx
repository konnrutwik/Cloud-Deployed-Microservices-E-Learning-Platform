import React, { useEffect, useState } from 'react'
import * as courseApi from '../../services/courseApi'
import Spinner from '../../components/Spinner.jsx'
import Alert from '../../components/Alert.jsx'

export default function AdminCourses() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ type: '', text: '' })

  const load = () => {
    setLoading(true)
    courseApi.getAdminCourses().then(({ data }) => setCourses(data)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this course? This removes it for every student.')) return
    try {
      await courseApi.adminDeleteCourse(id)
      setCourses((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not delete course.' })
    }
  }

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-3xl">All courses</h1>
      <p className="mt-2 text-ink/60">{courses.length} courses across the platform.</p>

      <Alert type={message.type}>{message.text}</Alert>

      <div className="mt-6 overflow-hidden rounded-lg border border-ink/10">
        <table className="w-full text-sm">
          <thead className="bg-ink/5 text-left text-xs uppercase tracking-wide text-ink/50">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Instructor</th>
              <th className="px-4 py-3">Modules</th>
              <th className="px-4 py-3">Enrollments</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.id} className="border-t border-ink/10">
                <td className="px-4 py-3 font-medium">{c.title}</td>
                <td className="px-4 py-3 text-ink/70">{c.instructorName}</td>
                <td className="px-4 py-3">{c.moduleCount}</td>
                <td className="px-4 py-3">{c.enrollmentCount}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${c.published ? 'bg-emerald-100 text-emerald-700' : 'bg-ink/10 text-ink/60'}`}>
                    {c.published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => handleDelete(c.id)} className="text-red-600 hover:underline">Delete</button>
                </td>
              </tr>
            ))}
            {courses.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-ink/50">No courses on the platform yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
