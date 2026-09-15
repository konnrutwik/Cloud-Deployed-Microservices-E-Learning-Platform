import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import Spinner from '../../components/Spinner.jsx'
import Alert from '../../components/Alert.jsx'

export default function InstructorMyCourses() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ type: '', text: '' })

  const load = () => {
    setLoading(true)
    courseApi.getMyInstructorCourses().then(({ data }) => setCourses(data)).finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this course? This cannot be undone.')) return
    try {
      await courseApi.deleteCourse(id)
      setCourses((prev) => prev.filter((c) => c.id !== id))
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not delete course.' })
    }
  }

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl">My courses</h1>
        <Link to="/instructor/courses/new" className="btn-primary">+ New course</Link>
      </div>

      <Alert type={message.type}>{message.text}</Alert>

      <div className="mt-8 overflow-hidden rounded-lg border border-ink/10">
        <table className="w-full text-sm">
          <thead className="bg-ink/5 text-left text-xs uppercase tracking-wide text-ink/50">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Modules</th>
              <th className="px-4 py-3">Students</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.id} className="border-t border-ink/10">
                <td className="px-4 py-3 font-medium">{c.title}</td>
                <td className="px-4 py-3">{c.moduleCount}</td>
                <td className="px-4 py-3">{c.enrollmentCount}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${c.published ? 'bg-emerald-100 text-emerald-700' : 'bg-ink/10 text-ink/60'}`}>
                    {c.published ? 'Published' : 'Draft'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-3">
                    <Link to={`/instructor/courses/${c.id}/edit`} className="text-brand-600 hover:underline">Edit</Link>
                    <Link to={`/instructor/courses/${c.id}/modules`} className="text-brand-600 hover:underline">Modules</Link>
                    <Link to={`/instructor/courses/${c.id}/students`} className="text-brand-600 hover:underline">Students</Link>
                    <button onClick={() => handleDelete(c.id)} className="text-red-600 hover:underline">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {courses.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-ink/50">No courses yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
