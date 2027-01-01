import type { BalanceSeries, CurrencyAmounts } from '@/core/api'
import { uncoveredIn } from '@/core/currencies'
import { bucketEnd } from './windows'

// Every currency converted, or one currency's own figures
export interface YearFigure {
  all: boolean
  currency: string
}

// A calendar year's balance as Core answered it: its end, its change over the year and, from the year before, its start
export interface YearBar {
  year: string
  end: number
  change: number | undefined
  changeRatio: number | undefined
  // The previous year's end; for the first year the series' opening, its initial amounts
  start: number | undefined
  // Still running: its end is today's balance
  current: boolean
  partial: boolean
}

// The balance today beside one change: the picked year's, or the whole history's, `year` then being its first
export interface YearsHeadline {
  total: number
  change: number | undefined
  year: string
  picked: boolean
}

function figureOf(amounts: CurrencyAmounts, { all, currency }: YearFigure) {
  if (all) {
    const converted = amounts.converted
    return converted ? { ...converted, partial: uncoveredIn(amounts).length > 0 } : undefined
  }
  const own = amounts.byCurrency.find((amount) => amount.currency === currency)
  return own ? { ...own, partial: false } : undefined
}

// A year with no figure for the selection has no bar rather than a zero
export function yearBarsOf(series: BalanceSeries, figure: YearFigure, today: string): YearBar[] {
  const bars: YearBar[] = []
  let previous = figureOf(series.opening, figure)?.total
  for (const { start, balance } of series.buckets) {
    const amount = figureOf(balance, figure)
    const before = previous
    previous = amount?.total
    if (!amount) continue
    bars.push({
      year: start.slice(0, 4),
      end: amount.total,
      change: amount.change ?? undefined,
      changeRatio: amount.changeRatio ?? undefined,
      start: before,
      current: bucketEnd(start, 'YEAR') > today,
      partial: amount.partial,
    })
  }
  return bars
}

export function yearsHeadline(
  series: BalanceSeries,
  figure: YearFigure,
  bars: YearBar[],
  picked: YearBar | undefined,
): YearsHeadline | undefined {
  const history = historyOf(series, figure, bars)
  if (!history) return undefined
  const { change, firstYear } = picked ? spanOf(picked) : history
  return { total: history.end, change, year: firstYear, picked: picked !== undefined }
}

// What the side card shows: one year's bar, or the whole history when no bar is picked
export interface YearSpan {
  firstYear: string
  lastYear: string
  start: number | undefined
  end: number
  change: number | undefined
  changeRatio: number | undefined
  current: boolean
}

export const spanOf = (bar: YearBar): YearSpan => ({
  firstYear: bar.year,
  lastYear: bar.year,
  start: bar.start,
  end: bar.end,
  change: bar.change,
  changeRatio: bar.changeRatio,
  current: bar.current,
})

// From the opening to today: the opening is the start, `totals` the end and the change over the whole series
export function historyOf(series: BalanceSeries, figure: YearFigure, bars: YearBar[]): YearSpan | undefined {
  const first = bars[0]
  const last = bars.at(-1)
  const totals = figureOf(series.totals, figure)
  if (!first || !last || !totals) return undefined
  return {
    firstYear: first.year,
    lastYear: last.year,
    start: figureOf(series.opening, figure)?.total,
    end: totals.total,
    change: totals.change ?? undefined,
    changeRatio: totals.changeRatio ?? undefined,
    current: last.current,
  }
}
