import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as authApi from '../../services/authApi'
import * as courseApi from '../../services/courseApi'
import StatCard from '../../components/StatCard.jsx'
import Spinner from '../../components/Spinner.jsx'

export default function AdminDashboard() {
  const [stats, setStats] = useState({ totalUsers: 0, totalStudents: 0, totalInstructors: 0, totalCourses: 0, totalEnrollments: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([authApi.getAllUsers(), courseApi.getAdminStats()])
      .then(([usersRes, statsRes]) => {
        const users = usersRes.data
        setStats({
          totalUsers: users.length,
          totalStudents: users.filter((u) => u.role === 'STUDENT').length,
          totalInstructors: users.filter((u) => u.role === 'INSTRUCTOR').length,
          totalCourses: statsRes.data.totalCourses,
          totalEnrollments: statsRes.data.totalEnrollments,
        })
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-3xl">Platform overview</h1>
      <p className="mt-2 text-ink/60">A snapshot of everything happening on Lumen.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total users" value={stats.totalUsers} />
        <StatCard label="Students" value={stats.totalStudents} accent="text-brand-600" />
        <StatCard label="Instructors" value={stats.totalInstructors} accent="text-clay" />
        <StatCard label="Courses" value={stats.totalCourses} />
        <StatCard label="Enrollments" value={stats.totalEnrollments} accent="text-emerald-600" />
      </div>

      <div className="mt-10 flex gap-4">
        <Link to="/admin/users" className="btn-secondary">Manage users</Link>
        <Link to="/admin/courses" className="btn-secondary">Manage courses</Link>
        <Link to="/admin/statistics" className="btn-secondary">Full statistics</Link>
      </div>
    </div>
  )
}
