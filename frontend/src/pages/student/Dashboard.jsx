import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import { useAuth } from '../../context/AuthContext.jsx'
import StatCard from '../../components/StatCard.jsx'
import Spinner from '../../components/Spinner.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'

export default function StudentDashboard() {
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState(null)
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      courseApi.getStudentAnalytics(),
      courseApi.getMyEnrollments(),
    ]).then(([a, e]) => {
      setAnalytics(a.data)
      setEnrollments(e.data)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-3xl">Welcome back, {user?.firstName}</h1>
      <p className="mt-2 text-ink/60">Here's how your learning is going.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Enrolled courses" value={analytics?.totalEnrolledCourses ?? 0} />
        <StatCard label="Completed" value={analytics?.completedCourses ?? 0} accent="text-emerald-600" />
        <StatCard label="In progress" value={analytics?.inProgressCourses ?? 0} accent="text-brand-600" />
        <StatCard label="Average progress" value={`${(analytics?.averageProgress ?? 0).toFixed(0)}%`} />
      </div>

      <div className="mt-12 flex items-center justify-between">
        <h2 className="font-display text-xl">Continue learning</h2>
        <Link to="/student/courses" className="text-sm font-medium text-brand-600 hover:underline">View all my courses</Link>
      </div>

      {enrollments.length === 0 ? (
        <div className="card mt-6">
          <p className="text-ink/60">You haven't enrolled in any courses yet.</p>
          <Link to="/courses" className="btn-primary mt-4 inline-flex">Browse courses</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {enrollments.slice(0, 4).map((e) => (
            <Link key={e.id} to={`/student/learn/${e.course.id}`} className="card hover:shadow-md">
              <p className="font-display text-lg">{e.course.title}</p>
              <p className="mt-1 text-sm text-ink/60">{e.course.instructorName}</p>
              <div className="mt-4">
                <ProgressBar percentage={e.progressPercentage} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
