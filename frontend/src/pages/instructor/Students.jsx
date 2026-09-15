import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import Spinner from '../../components/Spinner.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'

export default function InstructorStudents() {
  const { id: courseId } = useParams()
  const [course, setCourse] = useState(null)
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      courseApi.getCourseById(courseId),
      courseApi.getEnrolledStudents(courseId),
    ]).then(([c, s]) => {
      setCourse(c.data)
      setStudents(s.data)
    }).finally(() => setLoading(false))
  }, [courseId])

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <h1 className="font-display text-3xl">Students — {course?.title}</h1>
      <p className="mt-2 text-ink/60">{students.length} student{students.length === 1 ? '' : 's'} enrolled.</p>

      <div className="mt-8 flex flex-col gap-3">
        {students.map((s) => (
          <div key={s.studentId} className="card">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{s.studentName || `Student #${s.studentId}`}</p>
                {s.studentEmail && <p className="text-sm text-ink/60">{s.studentEmail}</p>}
              </div>
              <span className="text-sm text-ink/60">{s.progressPercentage.toFixed(0)}%</span>
            </div>
            <div className="mt-3">
              <ProgressBar percentage={s.progressPercentage} />
            </div>
          </div>
        ))}
        {students.length === 0 && <p className="text-ink/60">No students enrolled yet.</p>}
      </div>
    </div>
  )
}
