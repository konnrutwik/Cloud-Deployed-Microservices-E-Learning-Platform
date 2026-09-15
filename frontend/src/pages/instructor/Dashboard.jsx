import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import { useAuth } from '../../context/AuthContext.jsx'
import StatCard from '../../components/StatCard.jsx'
import Spinner from '../../components/Spinner.jsx'

export default function InstructorDashboard() {
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState(null)
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      courseApi.getInstructorAnalytics(),
      courseApi.getMyInstructorCourses(),
    ]).then(([a, c]) => {
      setAnalytics(a.data)
      setCourses(c.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-3xl">Hi {user?.firstName}, ready to teach?</h1>
      <p className="mt-2 text-ink/60">Here's an overview of your courses.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total courses" value={analytics?.totalCourses ?? 0} />
        <StatCard label="Total enrollments" value={analytics?.totalEnrollments ?? 0} accent="text-brand-600" />
        <StatCard label="Total students" value={analytics?.totalStudents ?? 0} accent="text-emerald-600" />
      </div>

      <div className="mt-12 flex items-center justify-between">
        <h2 className="font-display text-xl">Your courses</h2>
        <Link to="/instructor/courses/new" className="btn-primary">+ New course</Link>
      </div>

      {courses.length === 0 ? (
        <div className="card mt-6">
          <p className="text-ink/60">You haven't created any courses yet.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {courses.slice(0, 4).map((c) => (
            <div key={c.id} className="card">
              <p className="font-display text-lg">{c.title}</p>
              <p className="mt-1 text-sm text-ink/60">{c.moduleCount} modules · {c.enrollmentCount} students</p>
              <div className="mt-4 flex gap-3 text-sm">
                <Link to={`/instructor/courses/${c.id}/edit`} className="text-brand-600 hover:underline">Edit</Link>
                <Link to={`/instructor/courses/${c.id}/modules`} className="text-brand-600 hover:underline">Modules</Link>
                <Link to={`/instructor/courses/${c.id}/students`} className="text-brand-600 hover:underline">Students</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
