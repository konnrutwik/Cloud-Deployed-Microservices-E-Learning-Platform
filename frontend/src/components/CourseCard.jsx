import React from 'react'
import { Link } from 'react-router-dom'

export default function CourseCard({ course }) {
  return (
    <Link to={`/courses/${course.id}`} className="card flex flex-col gap-3 transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
          {course.categoryName || 'General'}
        </span>
        <span className="text-sm font-semibold text-ink">
          {Number(course.price) > 0 ? `$${Number(course.price).toFixed(2)}` : 'Free'}
        </span>
      </div>
      <h3 className="font-display text-lg leading-snug">{course.title}</h3>
      <p className="line-clamp-2 text-sm text-ink/60">{course.description}</p>
      <div className="mt-auto flex items-center justify-between border-t border-ink/10 pt-3 text-xs text-ink/50">
        <span>{course.instructorName}</span>
        <span>{course.moduleCount} module{course.moduleCount === 1 ? '' : 's'}</span>
      </div>
    </Link>
  )
}
