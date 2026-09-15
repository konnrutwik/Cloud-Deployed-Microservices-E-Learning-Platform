import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import { useAuth } from '../../context/AuthContext.jsx'
import Spinner from '../../components/Spinner.jsx'
import Alert from '../../components/Alert.jsx'

export default function CourseDetails() {
  const { id } = useParams()
  const { isAuthenticated, role } = useAuth()
  const navigate = useNavigate()

  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [enrolling, setEnrolling] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const load = () => {
    setLoading(true)
    courseApi.getCourseById(id)
      .then(({ data }) => setCourse(data))
      .catch(() => setMessage({ type: 'error', text: 'Course not found.' }))
      .finally(() => setLoading(false))
  }

  useEffect(load, [id])

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } })
      return
    }
    if (role !== 'STUDENT') {
      setMessage({ type: 'error', text: 'Only student accounts can enroll in courses.' })
      return
    }
    setEnrolling(true)
    try {
      await courseApi.enrollInCourse(id)
      setMessage({ type: 'success', text: 'You are enrolled! Head to "My Courses" to start learning.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not enroll in this course.' })
    } finally {
      setEnrolling(false)
    }
  }

  if (loading) return <Spinner />
  if (!course) return <div className="mx-auto max-w-3xl px-6 py-20"><Alert type="error">{message.text}</Alert></div>

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
        {course.categoryName || 'General'}
      </span>
      <h1 className="mt-4 font-display text-3xl">{course.title}</h1>
      <p className="mt-2 text-ink/60">by {course.instructorName}</p>

      <div className="mt-8 grid gap-8 md:grid-cols-3">
        <div className="md:col-span-2">
          <p className="text-ink/80">{course.description}</p>

          <h2 className="mt-10 font-display text-xl">Course content</h2>
          <ol className="mt-4 flex flex-col gap-3">
            {course.modules?.length ? course.modules.map((m, idx) => (
              <li key={m.id} className="card flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink/5 text-xs font-medium">
                  {idx + 1}
                </span>
                <div>
                  <p className="font-medium">{m.title}</p>
                  <p className="mt-1 text-sm text-ink/60 line-clamp-2">{m.content}</p>
                </div>
              </li>
            )) : <p className="text-sm text-ink/60">No modules published yet.</p>}
          </ol>
        </div>

        <div>
          <div className="card sticky top-24 flex flex-col gap-4">
            <p className="font-display text-2xl">
              {Number(course.price) > 0 ? `$${Number(course.price).toFixed(2)}` : 'Free'}
            </p>
            <Alert type={message.type}>{message.text}</Alert>
            <button onClick={handleEnroll} disabled={enrolling} className="btn-primary w-full py-2.5">
              {enrolling ? 'Enrolling…' : 'Enroll in this course'}
            </button>
            <dl className="mt-2 space-y-2 text-sm text-ink/60">
              <div className="flex justify-between"><dt>Modules</dt><dd>{course.moduleCount}</dd></div>
              <div className="flex justify-between"><dt>Enrolled students</dt><dd>{course.enrollmentCount}</dd></div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}
