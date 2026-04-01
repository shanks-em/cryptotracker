'use client'

import {
  AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { formatCurrency, formatDate } from '@/lib/formatters'
import type { PerformancePoint } from '@/types'

interface PortfolioChartProps {
  data:    PerformancePoint[]
  height?: number
}

// Tooltip personnalisé
function CustomTooltip({
  active, payload, label,
}: {
  active?:  boolean
  payload?: Array<{ value: number }>
  label?:   string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#1C2333] border border-[#2D3748] rounded-lg px-3 py-2 shadow-xl">
      <p className="text-slate-400 text-xs mb-0.5">{label}</p>
      <p className="text-white font-semibold text-sm">{formatCurrency(payload[0].value)}</p>
    </div>
  )
}

export function PortfolioChart({ data, height = 260 }: PortfolioChartProps) {
  if (!data || data.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center text-slate-500 text-sm gap-2"
        style={{ height }}
      >
        <svg className="w-10 h-10 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
            d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
        </svg>
        <p>No performance data yet</p>
        <p className="text-xs">Add transactions to get started</p>
      </div>
    )
  }

  // Couleur selon la tendance globale
  const isPositive = data[data.length - 1].value >= data[0].value
  const color      = isPositive ? '#10B981' : '#EF4444'

  const chartData = data.map((d) => ({
    date:  formatDate(d.date),
    value: d.value,
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
        <defs>
          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor={color} stopOpacity={0.25} />
            <stop offset="95%" stopColor={color} stopOpacity={0}    />
          </linearGradient>
        </defs>

        <CartesianGrid strokeDasharray="3 3" stroke="#1C2333" vertical={false} />

        <XAxis
          dataKey="date"
          tick={{ fill: '#64748B', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fill: '#64748B', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatCurrency(v, true)}
          width={75}
        />

        <Tooltip content={<CustomTooltip />} />

        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          fill="url(#areaGradient)"
          dot={false}
          activeDot={{ r: 4, fill: color, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
