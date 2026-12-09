import { useEffect, useMemo, useRef, useState } from 'react'
import { BalanceChart, type BalancePoint } from '@/core/charts/balance-chart'
import { CashflowChart, ExpenseChart, type CashflowPoint } from '@/core/charts/cashflow-chart'
import { TimeChart, type ChartEngine, type TimeChartOptions } from '@/core/charts/time-chart'
import type { DateWindow } from '@/core/charts/windows'
import { coloursOf } from '@/lib/chart-colours'
import { cn } from '@/lib/utils'

type ChartType<P> = new (engine: ChartEngine, element: HTMLElement, options: TimeChartOptions) => TimeChart<P>

interface ChartViewProps {
  currency: string
  compact?: boolean
  className?: string
}

// Mounts one currency's chart of either kind; the page above owns its data and its bounds
function TimeChartView<P>({
  type,
  data,
  bounds,
  currency,
  compact = false,
  className,
}: ChartViewProps & { type: ChartType<P>; data: P[]; bounds: DateWindow }) {
  const element = useRef<HTMLDivElement>(null)
  const [chart, setChart] = useState<TimeChart<P>>()

  useEffect(() => {
    const host = element.current
    if (!host) return
    let disposed = false
    let created: TimeChart<P> | undefined
    void TimeChart.load().then((engine) => {
      if (disposed) return
      created = new type(engine, host, { currency, colours: coloursOf(host), compact })
      setChart(created)
    })
    return () => {
      disposed = true
      created?.dispose()
      setChart(undefined)
    }
  }, [type, currency, compact])

  useEffect(() => {
    chart?.setData(data, { from: bounds.from, to: bounds.to })
  }, [chart, data, bounds.from, bounds.to])

  return <div ref={element} className={cn('h-56 w-full', className)} />
}

// Without bounds of its own, the line spans its first and last points
export function BalanceChartView({
  points,
  bounds,
  ...props
}: ChartViewProps & { points: BalancePoint[]; bounds?: DateWindow }) {
  const first = points[0]?.[0] ?? ''
  const last = points[points.length - 1]?.[0] ?? ''
  const span = useMemo(() => bounds ?? { from: first, to: last }, [bounds, first, last])
  return <TimeChartView type={BalanceChart} data={points} bounds={span} {...props} />
}

export function CashflowChartView({
  points,
  bounds,
  ...props
}: ChartViewProps & { points: CashflowPoint[]; bounds: DateWindow }) {
  return <TimeChartView type={CashflowChart} data={points} bounds={bounds} {...props} />
}

export function ExpenseChartView({
  points,
  bounds,
  ...props
}: ChartViewProps & { points: CashflowPoint[]; bounds: DateWindow }) {
  return <TimeChartView type={ExpenseChart} data={points} bounds={bounds} {...props} />
}
