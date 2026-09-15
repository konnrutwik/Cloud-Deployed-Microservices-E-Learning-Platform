import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import * as courseApi from '../../services/courseApi'
import Spinner from '../../components/Spinner.jsx'
import Alert from '../../components/Alert.jsx'

const emptyForm = { title: '', content: '', moduleOrder: 1 }

export default function ManageModules() {
  const { id: courseId } = useParams()
  const [course, setCourse] = useState(null)
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const load = async () => {
    setLoading(true)
    const [courseRes, modulesRes] = await Promise.all([
      courseApi.getCourseById(courseId),
      courseApi.getModules(courseId),
    ])
    setCourse(courseRes.data)
    setModules(modulesRes.data)
    setForm({ ...emptyForm, moduleOrder: modulesRes.data.length + 1 })
    setLoading(false)
  }

  useEffect(() => { load() }, [courseId])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const resetForm = () => {
    setForm({ ...emptyForm, moduleOrder: modules.length + 1 })
    setEditingId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })
    const payload = { title: form.title, content: form.content, moduleOrder: Number(form.moduleOrder) }
    try {
      if (editingId) {
        await courseApi.updateModule(courseId, editingId, payload)
      } else {
        await courseApi.addModule(courseId, payload)
      }
      resetForm()
      await load()
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not save module.' })
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (m) => {
    setEditingId(m.id)
    setForm({ title: m.title, content: m.content, moduleOrder: m.moduleOrder })
  }

  const handleDelete = async (moduleId) => {
    if (!window.confirm('Delete this module?')) return
    try {
      await courseApi.deleteModule(courseId, moduleId)
      await load()
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not delete module.' })
    }
  }

  if (loading) return <Spinner />

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <h1 className="font-display text-3xl">Modules — {course?.title}</h1>
      <p className="mt-2 text-ink/60">Add, reorder and edit the modules students will complete.</p>

      <Alert type={message.type}>{message.text}</Alert>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="font-display text-lg">{editingId ? 'Edit module' : 'Add a module'}</h2>
          <form onSubmit={handleSubmit} className="card mt-4 flex flex-col gap-4">
            <div>
              <label className="field-label" htmlFor="title">Title</label>
              <input id="title" name="title" required className="field-input" value={form.title} onChange={handleChange} />
            </div>
            <div>
              <label className="field-label" htmlFor="content">Content</label>
              <textarea id="content" name="content" required rows={5} className="field-input" value={form.content} onChange={handleChange} />
            </div>
            <div>
              <label className="field-label" htmlFor="moduleOrder">Order</label>
              <input id="moduleOrder" name="moduleOrder" type="number" min="1" required className="field-input" value={form.moduleOrder} onChange={handleChange} />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add module'}
              </button>
              {editingId && <button type="button" onClick={resetForm} className="btn-secondary">Cancel</button>}
            </div>
          </form>
        </div>

        <div>
          <h2 className="font-display text-lg">Modules ({modules.length})</h2>
          <ol className="mt-4 flex flex-col gap-3">
            {modules.map((m) => (
              <li key={m.id} className="card">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{m.moduleOrder}. {m.title}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-ink/60">{m.content}</p>
                  </div>
                  <div className="flex shrink-0 gap-3 text-sm">
                    <button onClick={() => handleEdit(m)} className="text-brand-600 hover:underline">Edit</button>
                    <button onClick={() => handleDelete(m.id)} className="text-red-600 hover:underline">Delete</button>
                  </div>
                </div>
              </li>
            ))}
            {modules.length === 0 && <p className="text-sm text-ink/50">No modules yet — add your first one.</p>}
          </ol>
        </div>
      </div>
    </div>
  )
}
