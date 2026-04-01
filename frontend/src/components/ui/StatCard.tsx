import { pnlColor } from '@/lib/formatters'

interface StatCardProps {
  label:      string
  value:      string
  sub?:       string
  pnlValue?:  number  // Si fourni, colorie le sub selon positif/négatif
  className?: string
}

export function StatCard({ label, value, sub, pnlValue, className = '' }: StatCardProps) {
  const subClass = pnlValue !== undefined ? pnlColor(pnlValue) : 'text-slate-500'

  return (
    <div className={`card ${className}`}>
      <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
        {label}
      </p>
      <p className="text-2xl font-bold text-white leading-tight">{value}</p>
      {sub && (
        <p className={`text-sm mt-1 ${subClass}`}>{sub}</p>
      )}
    </div>
  )
}
