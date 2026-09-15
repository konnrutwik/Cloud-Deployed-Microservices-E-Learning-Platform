import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import CourseCard from '../../components/CourseCard.jsx'
import Spinner from '../../components/Spinner.jsx'

export default function Home() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    courseApi.getCourses({ page: 0, size: 3 })
      .then(({ data }) => setCourses(data.content || []))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div>
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:pt-24">
        <div className="grid gap-12 md:grid-cols-2 md:items-center">
          <div>
            <p className="mb-4 text-sm font-medium uppercase tracking-wide text-clay">E-learning, unbundled</p>
            <h1 className="font-display text-4xl leading-tight md:text-5xl">
              Learn the skills that move your career, one module at a time.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-ink/60">
              Lumen connects students with practising instructors across programming,
              cloud engineering and data — with real courses, live progress tracking,
              and certificates that mean something.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/courses" className="btn-primary px-6 py-3 text-base">Browse courses</Link>
              <Link to="/register" className="btn-secondary px-6 py-3 text-base">Become an instructor</Link>
            </div>
          </div>
          <div className="card bg-brand-600 text-white">
            <p className="text-sm uppercase tracking-wide text-brand-100">This week on Lumen</p>
            <p className="mt-4 font-display text-3xl leading-snug">
              "70% of a course finished feels a lot more real when the bar actually moves."
            </p>
            <p className="mt-6 text-sm text-brand-100">Course progress, tracked module by module.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-display text-2xl">Popular right now</h2>
          <Link to="/courses" className="text-sm font-medium text-brand-600 hover:underline">View all courses</Link>
        </div>
        {loading ? (
          <Spinner />
        ) : courses.length === 0 ? (
          <p className="text-ink/60">No courses published yet — check back soon.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {courses.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
        )}
      </section>
    </div>
  )
}
