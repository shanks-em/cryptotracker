'use client'

import {
  PieChart, Pie, Cell, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import type { AssetAnalytics } from '@/types'

const COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16',
  '#F97316', '#6366F1',
]

interface AllocationChartProps {
  assets:  AssetAnalytics[]
  height?: number
}

function CustomTooltip({ active, payload }: {
  active?:  boolean
  payload?: Array<{ name: string; value: number }>
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#1C2333] border border-[#2D3748] rounded-lg px-3 py-2 shadow-xl">
      <p className="text-white font-medium text-sm">{payload[0].name}</p>
      <p className="text-slate-400 text-xs mt-0.5">{payload[0].value.toFixed(2)}%</p>
    </div>
  )
}

export function AllocationChart({ assets, height = 260 }: AllocationChartProps) {
  if (!assets || assets.length === 0) {
    return (
      <div className="flex items-center justify-center text-slate-500 text-sm" style={{ height }}>
        No assets to display
      </div>
    )
  }

  // Regroupe les petites positions (< 2%) en "Others"
  const big    = assets.filter((a) => a.allocation >= 2)
  const others = assets.filter((a) => a.allocation < 2).reduce((s, a) => s + a.allocation, 0)

  const data = [
    ...big.map((a) => ({ name: a.symbol, value: parseFloat(a.allocation.toFixed(2)) })),
    ...(others > 0 ? [{ name: 'Others', value: parseFloat(others.toFixed(2)) }] : []),
  ]

  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="45%"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} strokeWidth={0} />
          ))}
        </Pie>

        <Tooltip content={<CustomTooltip />} />

        <Legend
          iconType="circle"
          iconSize={8}
          formatter={(value) => (
            <span className="text-slate-400 text-xs">{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
