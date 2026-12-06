import { bucketEnd, type DateWindow } from '@/core/charts/windows'
import { shiftMonth } from '@/core/periods'

// Where the operations stop short of the period shown: `last` the last month holding any, `from` the first in the
// period, absent when the period holds none
export interface DataGap {
  last: string
  from?: string
}

// From every month's operation counts, Core's: a gap is at least one whole month in the period after the last month
// with operations. A month only begun, or a quiet few days, is not one.
export function dataGap(
  months: { start: string; count: { count: number }[] }[],
  window: DateWindow,
): DataGap | undefined {
  const active = months
    .filter((month) => month.count.some((each) => each.count > 0))
    .map((m) => m.start.slice(0, 7))
  const last = active.at(-1)
  if (!last) return undefined
  const first = window.from.slice(0, 7)
  const end = window.to.slice(0, 7)
  // The period's last month counts once it has ended, never while it runs
  const lastWhole = bucketEnd(`${end}-01`, 'MONTH') === window.to ? end : shiftMonth(end, -1)
  // The first month without operations that lies inside the period
  const missing = shiftMonth(last, 1) > first ? shiftMonth(last, 1) : first
  if (missing > lastWhole) return undefined
  return { last, from: active.find((month) => month >= first) }
}
