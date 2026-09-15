import React, { useEffect, useState } from 'react'
import * as courseApi from '../../services/courseApi'
import CourseCard from '../../components/CourseCard.jsx'
import Spinner from '../../components/Spinner.jsx'
import Pagination from '../../components/Pagination.jsx'

export default function Courses() {
  const [courses, setCourses] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    courseApi.getCategories().then(({ data }) => setCategories(data)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const params = { page, size: 9 }
    if (search) params.search = search
    if (categoryId) params.categoryId = categoryId

    courseApi.getCourses(params)
      .then(({ data }) => {
        setCourses(data.content || [])
        setTotalPages(data.totalPages || 1)
      })
      .catch(() => setCourses([]))
      .finally(() => setLoading(false))
  }, [page, search, categoryId])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(0)
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-14">
      <h1 className="font-display text-3xl">Explore courses</h1>
      <p className="mt-2 text-ink/60">Find your next skill across programming, cloud and data.</p>

      <form onSubmit={handleSearchSubmit} className="mt-8 flex flex-wrap gap-3">
        <input
          className="field-input max-w-xs"
          placeholder="Search courses…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="field-input max-w-xs"
          value={categoryId}
          onChange={(e) => { setCategoryId(e.target.value); setPage(0) }}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button type="submit" className="btn-primary">Search</button>
      </form>

      <div className="mt-10">
        {loading ? (
          <Spinner />
        ) : courses.length === 0 ? (
          <p className="text-ink/60">No courses match your search.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {courses.map((c) => <CourseCard key={c.id} course={c} />)}
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  )
}
