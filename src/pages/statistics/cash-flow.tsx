import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { ChartCoverageNote } from '@/components/coverage-note'
import { LoadError } from '@/components/load-error'
import { Pending } from '@/components/panel'
import type { CashflowPoint } from '@/core/charts/cashflow-chart'
import { cashflowFigures, cashflowOf, convertedCashflowOf } from '@/core/charts/windows'
import { formatMoney, formatMonthYear, formatSignedMagnitude } from '@/core/format'
import { useCashflow } from '@/hooks/use-cashflow'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'
import { cn } from '@/lib/utils'

// The Statistics page's Cash flow tab: a tile per month of the period, newest first and grouped by year — its net,
// what came in and what went out, all Core's, as are each year's totals — the month still running marked as such.
// Every currency converted under All, or one currency's own. The saved share per month is 4.23's follow-up.
export function CashFlowTab() {
  const { t } = useTranslation()
  const { workspaceId, today, period, window, accountIds, transfers, all, currency } = useStatisticsFilters()
  // Without a `from`, Core starts at the first income or expense
  const request = {
    from: window?.from,
    to: window?.to,
    accountIds,
    targetCurrency: currency,
    includeTransfers: transfers,
  }
  const cashflow = useCashflow(workspaceId, { ...request, granularity: 'MONTH' })
  // A single month's tile already says it all, and a yearly bucket would count the rest of its year
  const byYear = period.kind !== 'month'
  const yearly = useCashflow(workspaceId, { ...request, granularity: 'YEAR' }, byYear)
  const months = useMemo(
    () =>
      cashflow.data
        ? (all ? convertedCashflowOf(cashflow.data) : cashflowOf(cashflow.data, currency)).toReversed()
        : undefined,
    [cashflow.data, all, currency],
  )
  const totals = useMemo(() => {
    if (!byYear || !yearly.data) return undefined
    const years = all ? convertedCashflowOf(yearly.data) : cashflowOf(yearly.data, currency)
    return new Map(years.map((year) => [year.start.slice(0, 4), year]))
  }, [byYear, yearly.data, all, currency])

  if (cashflow.error) {
    return (
      <LoadError
        title={t('errors.loadSeries')}
        error={cashflow.error}
        onRetry={() => void cashflow.refetch()}
      />
    )
  }
  if (!cashflow.data || !months) return <Pending>{t('common.loading')}</Pending>
  if (months.length === 0) return <Pending>{t('statistics.cashFlow.empty')}</Pending>

  return (
    <div className="flex flex-col gap-6">
      {transfers && <p className="-mb-3 text-xs text-muted-foreground">{t('statistics.transfersCounted')}</p>}
      {yearsOf(months).map(({ year, months }) => (
        <section key={year} aria-labelledby={`cash-flow-${year}`} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 id={`cash-flow-${year}`} className="text-base font-bold">
              {year}
            </h2>
            <YearTotals total={totals?.get(year)} currency={currency} />
          </div>
          <ul
            aria-label={t('statistics.cashFlow.label', { year })}
            // As many 11 rem columns as fit: a long dinar net never squeezes into half a narrow phone
            className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3"
          >
            {months.map((month) => (
              <MonthTile
                key={month.start}
                month={month}
                currency={currency}
                running={month.start.slice(0, 7) === today.slice(0, 7)}
              />
            ))}
          </ul>
        </section>
      ))}
      {all && <ChartCoverageNote figures={cashflowFigures(cashflow.data)} />}
    </div>
  )
}

// The months, already newest first, as a run per calendar year
function yearsOf(months: CashflowPoint[]) {
  const years: { year: string; months: CashflowPoint[] }[] = []
  for (const month of months) {
    const year = month.start.slice(0, 4)
    if (years.at(-1)?.year === year) years.at(-1)!.months.push(month)
    else years.push({ year, months: [month] })
  }
  return years
}

const netTone = (net: number) => (net === 0 ? undefined : net > 0 ? 'text-positive' : 'text-negative')
const netOf = (net: number, currency: string) => formatMoney(net, currency).replace('-', '−')

function YearTotals({ total, currency }: { total: CashflowPoint | undefined; currency: string }) {
  const { t } = useTranslation()
  if (!total) return null

  return (
    <dl
      className={cn(
        'flex flex-1 flex-wrap items-baseline gap-x-4 gap-y-1 text-sm tabular-nums',
        total.partial && 'opacity-60',
      )}
    >
      <div className="mr-auto">
        <dt className="sr-only">{t('charts.cashflow.net')}</dt>
        <dd className={cn('text-base font-extrabold', netTone(total.net))}>{netOf(total.net, currency)}</dd>
      </div>
      <div className="flex gap-1.5">
        <dt className="text-muted-foreground">{t('charts.cashflow.income')}</dt>
        <dd className="font-semibold text-positive">{formatSignedMagnitude(total.income, currency, true)}</dd>
      </div>
      <div className="flex gap-1.5">
        <dt className="text-muted-foreground">{t('charts.cashflow.expense')}</dt>
        <dd className="font-semibold text-negative">
          {formatSignedMagnitude(total.expense, currency, false)}
        </dd>
      </div>
    </dl>
  )
}

function MonthTile({
  month,
  currency,
  running,
}: {
  month: CashflowPoint
  currency: string
  running: boolean
}) {
  const { t } = useTranslation()

  return (
    <li
      className={cn(
        'flex flex-col gap-1 rounded-2xl border bg-card px-4 py-3',
        // Still running: its figures will move, so it reads as provisional
        running && 'border-dashed',
        month.partial && 'opacity-60',
      )}
    >
      <span className="truncate text-xs font-semibold text-muted-foreground">
        {formatMonthYear(month.start)}
      </span>
      <span className={cn('text-lg font-extrabold tabular-nums', netTone(month.net))}>
        {netOf(month.net, currency)}
      </span>
      <dl className="flex flex-col text-xs tabular-nums">
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">{t('charts.cashflow.income')}</dt>
          <dd className="font-semibold text-positive">
            {formatSignedMagnitude(month.income, currency, true)}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted-foreground">{t('charts.cashflow.expense')}</dt>
          <dd className="font-semibold text-negative">
            {formatSignedMagnitude(month.expense, currency, false)}
          </dd>
        </div>
      </dl>
    </li>
  )
}
