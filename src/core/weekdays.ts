import type { CurrencyAmounts, Weekdays } from '@/core/api'
import { coverageOf } from '@/core/charts/windows'

export type DayOfWeek = Weekdays['weekdays'][number]['weekday']

export interface WeekdayBar {
  weekday: DayOfWeek
  // Core's average spending on the weekday, quiet days at zero
  average: number
  // Core's: the average over the period's daily mean, above 1 above it
  ratio?: number
}

// Whether the panel shows the display currency's own figures: with `only`, or with nothing converted
export const weekdaysFallback = (weekdays: Weekdays, only: boolean) =>
  only || coverageOf(weekdays.weekdays.map((row) => row.average)) === 'none'

// A figure as the panel shows it, with its ratio: converted, or the display currency's own
export const weekdayFigure = (amounts: CurrencyAmounts, currency: string, fallback: boolean) =>
  fallback ? amounts.byCurrency.find((amount) => amount.currency === currency) : amounts.converted

// The weekday furthest above the daily mean, by Core's ratio; none when no weekday is above it
export const peakWeekday = (bars: WeekdayBar[]) =>
  bars.reduce<WeekdayBar | undefined>(
    (peak, bar) => ((bar.ratio ?? 0) > Math.max(1, peak?.ratio ?? 0) ? bar : peak),
    undefined,
  )

// The weekday furthest below the daily mean, by Core's ratio; none when no weekday is below it
export const lowWeekday = (bars: WeekdayBar[]) =>
  bars.reduce<WeekdayBar | undefined>(
    (low, bar) => (bar.ratio !== undefined && bar.ratio < Math.min(1, low?.ratio ?? 1) ? bar : low),
    undefined,
  )

// Each weekday's average as the panel draws it; a weekday with no figure at zero
export const weekdayBars = (weekdays: Weekdays, currency: string, fallback: boolean): WeekdayBar[] =>
  weekdays.weekdays.map(({ weekday, average }) => {
    const figure = weekdayFigure(average, currency, fallback)
    return { weekday, average: figure?.total ?? 0, ratio: figure?.ratio ?? undefined }
  })
