import React from 'react'

export default function StatCard({ label, value, accent }) {
  return (
    <div className="card">
      <p className="text-sm text-ink/60">{label}</p>
      <p className={`mt-2 font-display text-3xl ${accent || 'text-ink'}`}>{value}</p>
    </div>
  )
}
