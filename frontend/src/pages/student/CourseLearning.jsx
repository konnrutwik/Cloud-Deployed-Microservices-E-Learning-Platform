import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import Spinner from '../../components/Spinner.jsx'
import Alert from '../../components/Alert.jsx'
import ProgressBar from '../../components/ProgressBar.jsx'

export default function CourseLearning() {
  const { courseId } = useParams()
  const [course, setCourse] = useState(null)
  const [modules, setModules] = useState([])
  const [progress, setProgress] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [completingId, setCompletingId] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [courseRes, modulesRes, progressRes] = await Promise.all([
        courseApi.getCourseById(courseId),
        courseApi.getModules(courseId),
        courseApi.getCourseProgress(courseId),
      ])
      setCourse(courseRes.data)
      setModules(modulesRes.data)
      setProgress(progressRes.data)
    } catch (err) {
      setMessage({ type: 'error', text: 'Unable to load this course.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [courseId])

  const handleComplete = async (moduleId) => {
    setCompletingId(moduleId)
    setMessage({ type: '', text: '' })
    try {
      const { data } = await courseApi.markModuleComplete(courseId, moduleId)
      setProgress(data)
      setModules((prev) => prev.map((m) => m.id === moduleId ? { ...m, completedByCurrentUser: true } : m))
      if (data.progressPercentage >= 100) {
        setMessage({ type: 'success', text: 'Course completed! A confirmation email is on its way.' })
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not update progress.' })
    } finally {
      setCompletingId(null)
    }
  }

  if (loading) return <Spinner />
  if (!course) return <div className="mx-auto max-w-3xl px-6 py-20"><Alert type="error">{message.text}</Alert></div>

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <h1 className="font-display text-3xl">{course.title}</h1>
      <p className="mt-2 text-ink/60">{course.instructorName}</p>

      <div className="card mt-6">
        <ProgressBar percentage={progress?.progressPercentage ?? 0} />
        <p className="mt-2 text-xs text-ink/50">
          {progress?.completedModules ?? 0} of {progress?.totalModules ?? 0} modules completed
        </p>
      </div>

      <Alert type={message.type}>{message.text}</Alert>

      <ol className="mt-8 flex flex-col gap-3">
        {modules.map((m, idx) => (
          <li key={m.id} className="card flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${m.completedByCurrentUser ? 'bg-emerald-100 text-emerald-700' : 'bg-ink/5'}`}>
                {m.completedByCurrentUser ? '✓' : idx + 1}
              </span>
              <div>
                <p className="font-medium">{m.title}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-ink/60">{m.content}</p>
              </div>
            </div>
            {!m.completedByCurrentUser && (
              <button
                onClick={() => handleComplete(m.id)}
                disabled={completingId === m.id}
                className="btn-secondary shrink-0"
              >
                {completingId === m.id ? 'Saving…' : 'Mark complete'}
              </button>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
