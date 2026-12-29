import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { BalanceByYear } from '@/components/balance-by-year'
import { BalanceChartView, CashflowChartView } from '@/components/balance-chart'
import { ChangeLine } from '@/components/change-chip'
import { ChartCoverageNote } from '@/components/coverage-note'
import { InitialsAvatar } from '@/components/initials-avatar'
import { LoadError } from '@/components/load-error'
import { Panel, Pending } from '@/components/panel'
import { PeriodSummary } from '@/components/period-summary'
import { TopCategoriesList } from '@/components/top-categories'
import type { BalanceSeries, Cashflow } from '@/core/api'
import { changeOf } from '@/core/balance-change'
import {
  bucketEnd,
  cashflowFigures,
  cashflowOf,
  convertedCashflowOf,
  convertedLineOf,
  granularityFor,
  lineOf,
  seriesFigures,
  type DateWindow,
} from '@/core/charts/windows'
import { dataGap, type DataGap } from '@/core/data-gap'
import { formatBalance, formatMonthYear } from '@/core/format'
import { balancesAsOf, changeStartOf, shownAccounts } from '@/core/statistics-filters'
import { useAccountRows } from '@/hooks/use-accounts'
import { usePeriodAmounts } from '@/hooks/use-balance-change'
import { useBalanceSeries } from '@/hooks/use-balance-series'
import { useCashflow } from '@/hooks/use-cashflow'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'

// The Statistics page's Summary tab: the period's figures, the balance line, the income and expense bars with the net
// over them — every currency converted, or one currency's own — and a glance at each tab after it, all over the
// filter bar's period and accounts
export function SummaryTab() {
  const { t } = useTranslation()
  const { workspaceId, today, window, accountIds, transfers, all, currency } = useStatisticsFilters()

  // The monthly series of the whole history fixes where all time begins; Core starts it at the first activity
  const history = useBalanceSeries(workspaceId, { granularity: 'MONTH', accountIds })
  // Every month's operation counts, whatever the period, to tell where the operations stop — an account's transfers
  // among them when they count, or one fed only by transfers would read as having none
  const months = useCashflow(workspaceId, { granularity: 'MONTH', accountIds, includeTransfers: transfers })
  const span =
    history.data && history.data.buckets.length > 0 ? { from: history.data.from, to: today } : undefined
  const shown = window ?? span
  const request = {
    granularity: shown ? granularityFor(shown) : ('MONTH' as const),
    from: window?.from,
    to: window?.to,
    accountIds,
    targetCurrency: currency,
  }
  const series = useBalanceSeries(workspaceId, request)
  // Without a `from`, Core starts the bars at the first income or expense, never an anchor or a transfer
  const cashflow = useCashflow(workspaceId, { ...request, includeTransfers: transfers })
  const error = history.error ?? months.error ?? series.error ?? cashflow.error

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <LoadError
          title={t('errors.loadSeries')}
          error={error}
          onRetry={() => {
            void history.refetch()
            void months.refetch()
            void series.refetch()
            void cashflow.refetch()
          }}
        />
      ) : !history.data || !months.data || !series.data || !cashflow.data ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : !span ? (
        <p className="text-sm text-muted-foreground">{t('charts.empty')}</p>
      ) : (
        <Figures
          window={{ from: window?.from ?? series.data.from, to: window?.to ?? today }}
          gaps={months.data}
          series={series.data}
          cashflow={cashflow.data}
          currency={currency}
          all={all}
          transfers={transfers}
          today={today}
        />
      )}

      <div className="grid items-start gap-4 md:grid-cols-3">
        <Preview
          title={t('statistics.summary.topExpenses')}
          tab="categories"
          link={t('statistics.summary.allCategories')}
        >
          <TopCategoriesList
            workspaceId={workspaceId}
            kind="EXPENSE"
            currency={currency}
            limit={3}
            window={window}
            accountIds={accountIds}
            only={!all}
          />
        </Preview>
        <Preview
          title={t('statistics.summary.topIncome')}
          tab="categories"
          link={t('statistics.summary.allCategories')}
        >
          <TopCategoriesList
            workspaceId={workspaceId}
            kind="INCOME"
            currency={currency}
            limit={3}
            window={window}
            accountIds={accountIds}
            only={!all}
          />
        </Preview>
        <Preview
          title={t('statistics.summary.accounts')}
          tab="accounts"
          link={t('statistics.summary.allAccounts')}
        >
          <AccountsGlance
            workspaceId={workspaceId}
            accountIds={accountIds}
            currency={all ? undefined : currency}
            asOf={balancesAsOf(window, today)}
          />
        </Preview>
      </div>
    </div>
  )
}

// The balance's change over the whole period picked, under the chart's title
function PeriodChange() {
  const { workspaceId, window, accountIds, all, currency } = useStatisticsFilters()
  const { amounts, from, error } = usePeriodAmounts(workspaceId, { window, accountIds, currency })
  const change = amounts && changeOf(amounts, currency, all)
  if (error || change === null) return null
  const start = window ? { day: changeStartOf(window) } : from ? { month: from } : undefined
  return <ChangeLine change={change} currency={currency} start={start} className="-mt-2" />
}

function Figures({
  window,
  gaps,
  series,
  cashflow,
  currency,
  all,
  transfers,
  today,
}: {
  // The period, or for all time from the balance's first activity to today
  window: DateWindow
  gaps: Cashflow
  series: BalanceSeries
  cashflow: Cashflow
  currency: string
  all: boolean
  // The one picked account's transfers are in the figures
  transfers: boolean
  today: string
}) {
  const { t } = useTranslation()
  const gap = dataGap(gaps.buckets, window)
  // Past the last month with operations the charts would be empty axes, so they end with it
  const lastDay = gap?.from ? bucketEnd(`${gap.last}-01`, 'MONTH') : undefined
  const bounds = lastDay && lastDay < window.to ? { from: window.from, to: lastDay } : window

  return (
    <>
      <PeriodSummary totals={cashflow.totals} currency={currency} converted={all} />
      {transfers && <p className="-mt-3 text-xs text-muted-foreground">{t('statistics.transfersCounted')}</p>}
      <BalanceByYear />
      {gap && <GapBanner gap={gap} />}
      {/* One time axis for both, one under the other at full width */}
      <div className="grid items-start gap-4">
        <Panel title={t(all ? 'charts.balanceInAll' : 'charts.balanceIn', { currency })} className="min-w-0">
          <PeriodChange />
          <BalanceLine currency={currency} all={all} today={today} series={series} bounds={bounds} />
          {all && <ChartCoverageNote figures={seriesFigures(series)} />}
        </Panel>
        <Panel
          title={t(all ? 'charts.cashflowInAll' : 'charts.cashflowIn', { currency })}
          className="min-w-0"
        >
          <CashflowBars currency={currency} all={all} cashflow={cashflow} bounds={bounds} />
          <Legend />
          {all && <ChartCoverageNote figures={cashflowFigures(cashflow)} />}
        </Panel>
      </div>
    </>
  )
}

// Says where the operations stop, so a quiet stretch at the end reads as missing data rather than as no spending
function GapBanner({ gap }: { gap: DataGap }) {
  const { t } = useTranslation()
  const month = (value: string) => formatMonthYear(`${value}-01`)
  return (
    <p
      role="status"
      className="rounded-2xl border border-warning-border bg-warning-soft px-4 py-3 text-sm font-semibold text-warning-foreground"
    >
      {gap.from
        ? t('statistics.summary.gap', { last: month(gap.last), from: month(gap.from) })
        : t('statistics.summary.gapEmpty', { last: month(gap.last) })}
    </p>
  )
}

function Legend() {
  const { t } = useTranslation()
  const keys = [
    { label: t('charts.cashflow.income'), colour: 'bg-positive' },
    { label: t('charts.cashflow.expense'), colour: 'bg-negative' },
    { label: t('charts.cashflow.net'), colour: 'bg-foreground' },
  ]
  return (
    <ul aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted-foreground">
      {keys.map((key) => (
        <li key={key.label} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-full ${key.colour}`} />
          {key.label}
        </li>
      ))}
    </ul>
  )
}

// A glance at one of the tabs after this one, its link keeping the filters
function Preview({
  title,
  tab,
  link,
  children,
}: {
  title: string
  tab: string
  link: string
  children: ReactNode
}) {
  const { search } = useLocation()
  return (
    <Panel
      title={title}
      className="min-w-0"
      footer={
        <Link
          to={{ pathname: `../${tab}`, search }}
          className="flex min-h-11 items-center px-1 text-caption font-bold"
        >
          {link}
        </Link>
      }
    >
      {children}
    </Panel>
  )
}

const GLANCE = 3

// The Accounts tab's first rows, at the period's end, each in its own currency: ranking them would mean converting
// balances per account, which Core does not yet (4.23's follow-ups)
function AccountsGlance({
  workspaceId,
  accountIds,
  currency,
  asOf,
}: {
  workspaceId: string
  accountIds: string[]
  // Undefined under All
  currency: string | undefined
  asOf: string | undefined
}) {
  const { t } = useTranslation()
  const { rows, archived } = useAccountRows(workspaceId, asOf)
  if (!rows || !archived) return <Pending>{t('common.loading')}</Pending>
  const picked = shownAccounts([...rows, ...archived], accountIds, currency)
  if (picked.length === 0) return <Pending>{t('statistics.accounts.none')}</Pending>

  return (
    <ul className="-mx-2 flex flex-col">
      {picked.slice(0, GLANCE).map(({ account, balance }) => (
        <li key={account.id} className="flex min-h-11 items-center gap-2.5 px-2">
          <InitialsAvatar name={account.name} colorId={account.id} />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
            {account.archived ? t('charts.archivedAccount', { name: account.name }) : account.name}
          </span>
          <span className="text-sm font-bold whitespace-nowrap">{formatBalance(balance)}</span>
        </li>
      ))}
    </ul>
  )
}

// Under All the bars are Core's converted figures; otherwise one currency's
function CashflowBars({
  currency,
  all,
  cashflow,
  bounds,
}: {
  currency: string
  all: boolean
  cashflow: Cashflow
  bounds: DateWindow
}) {
  const points = useMemo(
    () => (all ? convertedCashflowOf(cashflow) : cashflowOf(cashflow, currency)),
    [cashflow, currency, all],
  )
  return <CashflowChartView currency={currency} points={points} bounds={bounds} />
}

function BalanceLine({
  currency,
  all,
  today,
  series,
  bounds,
}: {
  currency: string
  all: boolean
  today: string
  series: BalanceSeries
  bounds: DateWindow
}) {
  const points = useMemo(
    () => (all ? convertedLineOf(series, today) : lineOf(series, currency, today)),
    [series, currency, today, all],
  )
  return <BalanceChartView currency={currency} points={points} bounds={bounds} />
}
