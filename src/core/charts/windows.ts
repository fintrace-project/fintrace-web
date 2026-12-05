import type { BalanceSeries, Cashflow, ConvertedAmount, Granularity } from '@/core/api'
import { addDays, isoDate, localDate } from '@/core/dates'
import type { BalancePoint } from './balance-chart'
import type { CashflowPoint } from './cashflow-chart'

// A span of whole days, both ends included, as `YYYY-MM-DD`
export interface DateWindow {
  from: string
  to: string
}

export const daysBetween = (from: string, to: string) =>
  Math.round((localDate(to).getTime() - localDate(from).getTime()) / 86_400_000)

// §11.3: the UI picks the granularity from the visible window, Core only answers for it (spike 4.1's thresholds)
export function granularityFor(window: DateWindow): Granularity {
  const days = daysBetween(window.from, window.to)
  if (days > 540) return 'MONTH'
  if (days > 92) return 'WEEK'
  return 'DAY'
}

// Shortest first, as a span reads left to right
export const PRESETS = ['1M', '3M', '6M', '1Y', 'ALL'] as const
export type Preset = (typeof PRESETS)[number]

const PRESET_DAYS: Record<Exclude<Preset, 'ALL'>, number> = { '1M': 30, '3M': 91, '6M': 182, '1Y': 365 }

// The window a preset shows, ending where the history ends and never starting before it
export function presetWindow(preset: Preset, history: DateWindow): DateWindow {
  if (preset === 'ALL') return history
  const from = addDays(history.to, -PRESET_DAYS[preset])
  return { from: from < history.from ? history.from : from, to: history.to }
}

// The bucket's last day, where its balance is drawn: Core's figure is the balance at the bucket's end (§11.4)
export function bucketEnd(start: string, granularity: Granularity): string {
  const d = localDate(start)
  const next = {
    DAY: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1),
    WEEK: new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7),
    MONTH: new Date(d.getFullYear(), d.getMonth() + 1, 1),
    YEAR: new Date(d.getFullYear() + 1, 0, 1),
  }[granularity]
  return addDays(isoDate(next), -1)
}

// One currency's line: each bucket's figure for it, drawn at the bucket's end and never after `today`, where
// the current bucket's figure was measured. Every bucket carries every currency (D3); nothing is summed.
export function lineOf(series: BalanceSeries, currency: string, today: string): [string, number][] {
  return series.buckets.flatMap(({ start, balance }) => {
    const figure = balance.byCurrency.find((amount) => amount.currency === currency)
    if (!figure) return []
    const end = bucketEnd(start, series.granularity)
    return [[end < today ? end : today, figure.total] as [string, number]]
  })
}

// One currency's bars: each bucket's figures for it as Core sent them. A currency the selection does not hold
// has no bucket to show, and none is invented (D3).
export function cashflowOf(cashflow: Cashflow, currency: string): CashflowPoint[] {
  const of = (amounts: { byCurrency: { currency: string; total: number }[] }) =>
    amounts.byCurrency.find((amount) => amount.currency === currency)?.total
  return cashflow.buckets.flatMap(({ start, income, expense, net, count }) => {
    const figures = { income: of(income), expense: of(expense), net: of(net) }
    if (figures.income === undefined || figures.expense === undefined || figures.net === undefined) return []
    return [
      {
        start,
        last: bucketEnd(start, cashflow.granularity),
        income: figures.income,
        expense: figures.expense,
        net: figures.net,
        count: count.find((c) => c.currency === currency)?.count ?? 0,
      },
    ]
  })
}

// A converted figure leaves out a held currency when Core could not convert it (§11.4)
const partial = (amount: ConvertedAmount, held: string[]) =>
  held.some((currency) => !amount.coveredCurrencies.includes(currency))

// Every currency's line in one: each bucket's converted total, at the same dates as lineOf, marked partial where
// a held currency is left out. A bucket with nothing converted has no point rather than a zero.
export function convertedLineOf(series: BalanceSeries, held: string[], today: string): BalancePoint[] {
  return series.buckets.flatMap(({ start, balance }) => {
    const converted = balance.converted
    if (!converted) return []
    const end = bucketEnd(start, series.granularity)
    return [[end < today ? end : today, converted.total, partial(converted, held)] as BalancePoint]
  })
}

// Every currency's bars in one: each bucket's converted income, expense and net, partial where any of them leaves
// a held currency out, and no bar where any is unconverted. The count sums operations, not money.
export function convertedCashflowOf(cashflow: Cashflow, held: string[]): CashflowPoint[] {
  return cashflow.buckets.flatMap(({ start, income, expense, net, count }) => {
    const [i, e, n] = [income.converted, expense.converted, net.converted]
    if (!i || !e || !n) return []
    return [
      {
        start,
        last: bucketEnd(start, cashflow.granularity),
        income: i.total,
        expense: e.total,
        net: n.total,
        count: count.reduce((sum, c) => sum + c.count, 0),
        partial: [i, e, n].some((figure) => partial(figure, held)),
      },
    ]
  })
}

// How much of a period's converted figures cover every held currency: all of them, some, or none at all
export function coverageOf(
  amounts: (ConvertedAmount | null | undefined)[],
  held: string[],
): 'full' | 'partial' | 'none' {
  if (amounts.length === 0 || amounts.every((amount) => !amount)) return 'none'
  return amounts.some((amount) => !amount || partial(amount, held)) ? 'partial' : 'full'
}

// The held currencies some converted figure leaves out, for the note saying what a partial period lacks
export function missingFrom(amounts: (ConvertedAmount | null | undefined)[], held: string[]): string[] {
  return held.filter((currency) =>
    amounts.some((amount) => amount && !amount.coveredCurrencies.includes(currency)),
  )
}

// This month up to today, the span of the year of months' last bucket as the overview reads it
export const monthSoFar = (today: string): DateWindow => ({ from: today.slice(0, 8) + '01', to: today })

// A year of months: from the first day of this month a year ago to this month's last day, thirteen in all, so
// this month stands beside the same month last year
export function yearOfMonths(today: string): DateWindow {
  const from = `${Number(today.slice(0, 4)) - 1}${today.slice(4, 8)}01`
  return { from, to: bucketEnd(today.slice(0, 8) + '01', 'MONTH') }
}
