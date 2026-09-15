import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import Spinner from '../../components/Spinner.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'

export default function StudentProgress() {
  const [enrollments, setEnrollments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    courseApi.getMyEnrollments()
      .then(({ data }) => setEnrollments(data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <h1 className="font-display text-3xl">My progress</h1>
      <p className="mt-2 text-ink/60">Track how far you've come in every course.</p>

      <div className="mt-8 flex flex-col gap-4">
        {enrollments.map((e) => (
          <div key={e.id} className="card">
            <div className="flex items-center justify-between">
              <Link to={`/student/learn/${e.course.id}`} className="font-medium hover:text-brand-600">
                {e.course.title}
              </Link>
              <span className="text-sm text-ink/60">{e.progressPercentage.toFixed(0)}%</span>
            </div>
            <div className="mt-3">
              <ProgressBar percentage={e.progressPercentage} />
            </div>
          </div>
        ))}
        {enrollments.length === 0 && <p className="text-ink/60">No progress to show yet.</p>}
      </div>
    </div>
  )
}
