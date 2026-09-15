import React from 'react'

const styles = {
  error: 'bg-red-50 text-red-700 border-red-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  info: 'bg-brand-50 text-brand-700 border-brand-100',
}

export default function Alert({ type = 'info', children }) {
  if (!children) return null
  return (
    <div className={`rounded-md border px-4 py-3 text-sm ${styles[type]}`} role="alert">
      {children}
    </div>
  )
}
