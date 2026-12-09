import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChartCoverageNote } from '@/components/coverage-note'
import { LoadError } from '@/components/load-error'
import { WeekdayChart } from '@/core/charts/weekday-chart'
import type { DateWindow } from '@/core/charts/windows'
import {
  formatDayOfWeek,
  formatLongDayOfWeek,
  formatMoney,
  formatShortDate,
  formatPercent,
} from '@/core/format'
import { peakWeekday, weekdayBars, weekdayFigure, weekdaysFallback, type WeekdayBar } from '@/core/weekdays'
import { useCashflow } from '@/hooks/use-cashflow'
import { useWeekdays } from '@/hooks/use-weekdays'
import { coloursOf } from '@/lib/chart-colours'

// The Habits tab's spending by weekday (3.16): Core's average for each weekday over the filters' period, quiet days
// at zero, the weekdays above the daily mean marked and that mean named. With no window, all time.
export function WeekdaysCard({
  workspaceId,
  window,
  currency,
  accountIds,
  only,
}: {
  workspaceId: string
  window?: DateWindow
  currency: string
  accountIds?: string[]
  only: boolean
}) {
  const { t } = useTranslation()
  const weekdays = useWeekdays(workspaceId, window, currency, { accountIds })
  const data = weekdays.data
  const fallback = data ? weekdaysFallback(data, only) : false
  const bars = useMemo(
    () => (data ? weekdayBars(data, currency, fallback) : undefined),
    [data, currency, fallback],
  )
  const empty = bars?.every((bar) => bar.average === 0)
  const peak = bars && peakWeekday(bars)
  // Core's daily mean, which the weekdays' ratios are of (§11.4), asked over the very days the averages cover
  const cashflow = useCashflow(
    workspaceId,
    { granularity: 'YEAR', from: data?.from, to: data?.to, accountIds, targetCurrency: currency },
    data !== undefined,
  )
  const perDay =
    cashflow.data && weekdayFigure(cashflow.data.totals.perDay.expense, currency, fallback)?.total

  return (
    <section
      aria-label={t('statistics.habits.weekdays')}
      className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-card px-4 py-4 md:px-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold">{t('statistics.habits.weekdays')}</h2>
        {peak?.ratio !== undefined && !empty && (
          <p className="text-sm">
            {t('statistics.habits.weekdaysPeak', {
              weekday: formatLongDayOfWeek(peak.weekday),
              // Core's ratio to the daily mean read as how much higher: 1.3 is 30%
              percent: formatPercent(peak.ratio - 1),
            })}
          </p>
        )}
        {data && (
          <p className="text-xs text-muted-foreground">
            {t('statistics.habits.weekdaysScope', {
              from: formatShortDate(data.from),
              to: formatShortDate(data.to),
            })}
          </p>
        )}
      </div>

      {weekdays.error ? (
        <LoadError
          title={t('errors.loadSeries')}
          error={weekdays.error}
          onRetry={() => void weekdays.refetch()}
        />
      ) : !data || !bars ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : empty ? (
        <p className="text-sm text-muted-foreground">{t('statistics.habits.weekdaysEmpty')}</p>
      ) : (
        <>
          <WeekdayChartView bars={bars} perDay={perDay} currency={currency} />
          {/* The chart's figures for a screen reader, which the canvas hides from */}
          <dl className="sr-only">
            {bars.map((bar) => (
              <div key={bar.weekday}>
                <dt>{formatDayOfWeek(bar.weekday)}</dt>
                <dd>{formatMoney(bar.average, currency)}</dd>
              </div>
            ))}
          </dl>
          {/* The mean's figure is the line's tag, which the canvas hides from a screen reader */}
          {perDay !== undefined && (
            <p className="sr-only">
              {t('statistics.habits.avgPerDay', { amount: formatMoney(perDay, currency) })}
            </p>
          )}
          <p aria-hidden className="flex items-center gap-4 border-t pt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-[3px] bg-(--ws)" />
              {t('statistics.habits.weekdaysAbove')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-[3px] bg-(--ws) opacity-25" />
              {t('statistics.habits.weekdaysBelow')}
            </span>
          </p>
          {!only && (
            <ChartCoverageNote figures={data.weekdays.map((row) => row.average)} fallback={currency} />
          )}
        </>
      )}
    </section>
  )
}

// Mounts the bars once ECharts has loaded, as the other charts do
function WeekdayChartView({
  bars,
  perDay,
  currency,
}: {
  bars: WeekdayBar[]
  perDay?: number
  currency: string
}) {
  const element = useRef<HTMLDivElement>(null)
  const [chart, setChart] = useState<WeekdayChart>()

  useEffect(() => {
    const host = element.current
    if (!host) return
    let disposed = false
    let created: WeekdayChart | undefined
    void WeekdayChart.load().then((engine) => {
      if (disposed) return
      created = new WeekdayChart(engine, host, coloursOf(host), currency)
      setChart(created)
    })
    return () => {
      disposed = true
      created?.dispose()
      setChart(undefined)
    }
  }, [currency])

  useEffect(() => {
    chart?.setData(bars, perDay)
  }, [chart, bars, perDay])

  // touch-pan-y: one finger over the bars still scrolls the page
  return <div ref={element} aria-hidden className="h-60 w-full touch-pan-y" />
}
