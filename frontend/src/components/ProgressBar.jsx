import React from 'react'

export default function ProgressBar({ percentage = 0 }) {
  const pct = Math.max(0, Math.min(100, percentage))
  return (
    <div className="w-full">
      <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10">
        <div
          className="h-full rounded-full bg-brand-600 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1 text-xs text-ink/60">{pct.toFixed(0)}% complete</p>
    </div>
  )
}
