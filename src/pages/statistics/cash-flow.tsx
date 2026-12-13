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
// what came in and what went out, all Core's — the month still running marked as such. Every currency converted
// under All, or one currency's own. The saved share per month waits for Core's ratios per bucket (4.23's follow-ups).
export function CashFlowTab() {
  const { t } = useTranslation()
  const { workspaceId, today, window, accountIds, transfers, all, currency } = useStatisticsFilters()
  // Without a `from`, Core starts at the first income or expense
  const cashflow = useCashflow(workspaceId, {
    granularity: 'MONTH',
    from: window?.from,
    to: window?.to,
    accountIds,
    targetCurrency: currency,
    includeTransfers: transfers,
  })
  const months = useMemo(
    () =>
      cashflow.data
        ? (all ? convertedCashflowOf(cashflow.data) : cashflowOf(cashflow.data, currency)).toReversed()
        : undefined,
    [cashflow.data, all, currency],
  )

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
          <h2 id={`cash-flow-${year}`} className="text-base font-bold">
            {year}
          </h2>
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
  const tone = month.net === 0 ? undefined : month.net > 0 ? 'text-positive' : 'text-negative'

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
      <span className={cn('text-lg font-extrabold tabular-nums', tone)}>
        {formatMoney(month.net, currency).replace('-', '−')}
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
