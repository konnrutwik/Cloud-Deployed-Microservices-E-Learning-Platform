import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import Alert from '../../components/Alert.jsx'
import Spinner from '../../components/Spinner.jsx'

const emptyForm = { title: '', description: '', categoryId: '', price: '0', thumbnailUrl: '', published: true }

export default function CourseForm({ mode }) {
  const isEdit = mode === 'edit'
  const { id } = useParams()
  const navigate = useNavigate()

  const [form, setForm] = useState(emptyForm)
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    courseApi.getCategories().then(({ data }) => setCategories(data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!isEdit) return
    courseApi.getCourseById(id).then(({ data }) => {
      setForm({
        title: data.title,
        description: data.description,
        categoryId: data.categoryId || '',
        price: String(data.price ?? '0'),
        thumbnailUrl: data.thumbnailUrl || '',
        published: data.published,
      })
    }).finally(() => setLoading(false))
  }, [id, isEdit])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })
    const payload = {
      title: form.title,
      description: form.description,
      categoryId: form.categoryId ? Number(form.categoryId) : null,
      price: Number(form.price) || 0,
      thumbnailUrl: form.thumbnailUrl || null,
      published: form.published,
    }
    try {
      if (isEdit) {
        await courseApi.updateCourse(id, payload)
        setMessage({ type: 'success', text: 'Course updated.' })
      } else {
        const { data } = await courseApi.createCourse(payload)
        navigate(`/instructor/courses/${data.id}/modules`)
        return
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not save course.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-2xl px-6 py-14">
      <h1 className="font-display text-3xl">{isEdit ? 'Edit course' : 'Create a course'}</h1>
      <p className="mt-2 text-ink/60">
        {isEdit ? 'Update the course details below.' : "You'll be able to add modules right after creating the course."}
      </p>

      <Alert type={message.type}>{message.text}</Alert>

      <form onSubmit={handleSubmit} className="card mt-6 flex flex-col gap-4">
        <div>
          <label className="field-label" htmlFor="title">Title</label>
          <input id="title" name="title" required className="field-input" value={form.title} onChange={handleChange} />
        </div>
        <div>
          <label className="field-label" htmlFor="description">Description</label>
          <textarea id="description" name="description" required rows={5} className="field-input" value={form.description} onChange={handleChange} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="field-label" htmlFor="categoryId">Category</label>
            <select id="categoryId" name="categoryId" className="field-input" value={form.categoryId} onChange={handleChange}>
              <option value="">None</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="price">Price (USD)</label>
            <input id="price" name="price" type="number" min="0" step="0.01" className="field-input" value={form.price} onChange={handleChange} />
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="thumbnailUrl">Thumbnail URL (optional)</label>
          <input id="thumbnailUrl" name="thumbnailUrl" className="field-input" value={form.thumbnailUrl} onChange={handleChange} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="published" checked={form.published} onChange={handleChange} />
          Published (visible to students)
        </label>
        <button type="submit" disabled={saving} className="btn-primary mt-2">
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create course & add modules'}
        </button>
      </form>
    </div>
  )
}
