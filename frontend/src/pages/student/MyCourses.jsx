import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import Spinner from '../../components/Spinner.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'

export default function MyCourses() {
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    courseApi.getMyEnrollments()
      .then(({ data }) => setEnrollments(data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-3xl">My courses</h1>
      <p className="mt-2 text-ink/60">Everything you're currently enrolled in.</p>

      {enrollments.length === 0 ? (
        <div className="card mt-8">
          <p className="text-ink/60">No enrollments yet.</p>
          <Link to="/courses" className="btn-primary mt-4 inline-flex">Browse courses</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {enrollments.map((e) => (
            <Link key={e.id} to={`/student/learn/${e.course.id}`} className="card hover:shadow-md">
              <p className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 inline-block">
                {e.course.categoryName || 'General'}
              </p>
              <p className="mt-3 font-display text-lg">{e.course.title}</p>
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
