import React, { useEffect, useState } from 'react'
import * as authApi from '../../services/authApi'
import * as courseApi from '../../services/courseApi'
import StatCard from '../../components/StatCard.jsx'
import Spinner from '../../components/Spinner.jsx'

export default function AdminStatistics() {
  const [users, setUsers] = useState([])
  const [courses, setCourses] = useState([])
  const [platformStats, setPlatformStats] = useState({ totalCourses: 0, totalEnrollments: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      authApi.getAllUsers(),
      courseApi.getAdminCourses(),
      courseApi.getAdminStats(),
    ]).then(([u, c, s]) => {
      setUsers(u.data)
      setCourses(c.data)
      setPlatformStats(s.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  const students = users.filter((u) => u.role === 'STUDENT').length
  const instructors = users.filter((u) => u.role === 'INSTRUCTOR').length
  const admins = users.filter((u) => u.role === 'ADMIN').length
  const published = courses.filter((c) => c.published).length
  const draft = courses.length - published

  const topCourses = [...courses]
    .sort((a, b) => (b.enrollmentCount || 0) - (a.enrollmentCount || 0))
    .slice(0, 5)

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-3xl">Platform statistics</h1>
      <p className="mt-2 text-ink/60">Detailed breakdown of users, courses and enrollments.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total users" value={users.length} />
        <StatCard label="Total courses" value={platformStats.totalCourses} />
        <StatCard label="Total enrollments" value={platformStats.totalEnrollments} accent="text-brand-600" />
        <StatCard label="Published courses" value={published} accent="text-emerald-600" />
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div className="card">
          <h2 className="font-display text-lg">Users by role</h2>
          <ul className="mt-4 flex flex-col gap-3 text-sm">
            <li className="flex justify-between"><span>Students</span><span className="font-medium">{students}</span></li>
            <li className="flex justify-between"><span>Instructors</span><span className="font-medium">{instructors}</span></li>
            <li className="flex justify-between"><span>Admins</span><span className="font-medium">{admins}</span></li>
          </ul>
        </div>

        <div className="card">
          <h2 className="font-display text-lg">Courses by status</h2>
          <ul className="mt-4 flex flex-col gap-3 text-sm">
            <li className="flex justify-between"><span>Published</span><span className="font-medium">{published}</span></li>
            <li className="flex justify-between"><span>Draft</span><span className="font-medium">{draft}</span></li>
          </ul>
        </div>
      </div>

      <div className="mt-8 card">
        <h2 className="font-display text-lg">Top courses by enrollment</h2>
        <ol className="mt-4 flex flex-col gap-3 text-sm">
          {topCourses.map((c, idx) => (
            <li key={c.id} className="flex items-center justify-between border-b border-ink/10 pb-2 last:border-0">
              <span>{idx + 1}. {c.title}</span>
              <span className="font-medium">{c.enrollmentCount} enrolled</span>
            </li>
          ))}
          {topCourses.length === 0 && <p className="text-ink/50">No courses yet.</p>}
        </ol>
      </div>
    </div>
  )
}
