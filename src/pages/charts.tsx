import { Check, ChevronsUpDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useSearchParams } from 'react-router'
import { BalanceChartView, CashflowChartView } from '@/components/balance-chart'
import { LoadError } from '@/components/load-error'
import { PageHeader } from '@/components/page-header'
import { Panel } from '@/components/panel'
import { PeriodPicker } from '@/components/period-bar'
import { PeriodSummary } from '@/components/period-summary'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Account, BalanceSeries, Cashflow, ConvertedAmount } from '@/core/api'
import {
  cashflowOf,
  convertedCashflowOf,
  convertedLineOf,
  coverageOf,
  granularityFor,
  lineOf,
  missingFrom,
  type DateWindow,
} from '@/core/charts/windows'
import { ALL, displayCurrency } from '@/core/currencies'
import { isoDate } from '@/core/dates'
import { parsePeriod, periodParam, periodWindow, type Period } from '@/core/periods'
import { useAccounts, useCurrencyTotals } from '@/hooks/use-accounts'
import { useBalanceSeries } from '@/hooks/use-balance-series'
import { useCashflow } from '@/hooks/use-cashflow'
import { useWorkspace } from '@/hooks/use-workspaces'
import { cn } from '@/lib/utils'

// The balance line and, in a panel of its own, the income and expense bars — every currency converted, or one
// currency's own — over a period picked as on the Statistics page. Everything shown is in the URL, so a reload or a
// link shows the same charts: `?period=` (this year when absent), `?currency=` (all currencies when absent),
// `?account=`.
export function ChartsPage() {
  // WorkspaceLayout renders this page only for a workspace id it has found
  const workspaceId = useParams().workspaceId!
  const workspace = useWorkspace(workspaceId)!
  const { t } = useTranslation()
  const [today] = useState(() => isoDate(new Date()))
  const [params, setParams] = useSearchParams()

  const thisYear = today.slice(0, 4)
  const raw = params.get('period')
  const period: Period = raw === null ? { kind: 'year', year: thisYear } : parsePeriod(raw, today)
  const window = periodWindow(period, today)

  const accounts = useAccounts(workspaceId)
  const account = accounts.data?.find((candidate) => candidate.id === params.get('account'))
  const accountId = account?.id
  const totals = useCurrencyTotals(workspaceId).data
  // Kept as one array while the totals stay the same, since the converted charts' points are memoised on it
  const held = useMemo(() => totals?.byCurrency.map((amount) => amount.currency) ?? [], [totals])
  const picked = params.get('currency') ?? undefined
  // With several currencies and no account, All is the default; it converts into the workspace's own currency
  const all = !account && held.length > 1 && (picked === undefined || picked === ALL)
  const currency = all
    ? workspace.defaultCurrency
    : (account?.currency ?? displayCurrency(held, picked, workspace.defaultCurrency))

  // Every control replaces the entry, as on Statistics, so Back leaves the page
  const update = (changes: Record<string, string | undefined>) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined) next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true },
    )

  // The monthly series of the whole history fixes where all time begins; Core starts it at the first activity
  const history = useBalanceSeries(workspaceId, { granularity: 'MONTH', accountId })
  const span =
    history.data && history.data.buckets.length > 0 ? { from: history.data.from, to: today } : undefined
  const shown = window ?? span
  const request = {
    granularity: shown ? granularityFor(shown) : ('MONTH' as const),
    from: window?.from,
    to: window?.to,
    accountId,
  }
  const series = useBalanceSeries(workspaceId, request)
  // Without a `from`, Core starts the bars at the first income or expense, never an anchor or a transfer
  const cashflow = useCashflow(workspaceId, request)
  const error = history.error ?? series.error ?? cashflow.error

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('sections.charts')} />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <PeriodPicker
          workspaceId={workspaceId}
          period={period}
          today={today}
          onPick={(next) =>
            update({ period: next.kind === 'year' && next.year === thisYear ? undefined : periodParam(next) })
          }
        />
        <AccountPicker
          accounts={accounts.data}
          accountId={accountId}
          onPick={(id) => update({ account: id })}
        />
        {!account && held.length > 1 && (
          <CurrencyPicker
            held={held}
            currency={all ? undefined : currency}
            // All currencies is the default, so it leaves the address as an absent currency does
            onPick={(value) => update({ currency: value })}
          />
        )}
      </div>

      {error ? (
        <LoadError
          title={t('errors.loadSeries')}
          error={error}
          onRetry={() => {
            void history.refetch()
            void series.refetch()
            void cashflow.refetch()
          }}
        />
      ) : !history.data || !series.data || !cashflow.data ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : !span ? (
        <p className="text-sm text-muted-foreground">{t('charts.empty')}</p>
      ) : (
        <>
          <PeriodSummary totals={cashflow.data.totals} currency={currency} converted={all} />
          {/* One time axis for both: the period, or for all time from the balance's first activity to today */}
          <Panel title={t(all ? 'charts.balanceInAll' : 'charts.balanceIn', { currency })}>
            <BalanceLine
              currency={currency}
              all={all ? held : undefined}
              today={today}
              series={series.data}
              bounds={{ from: window?.from ?? series.data.from, to: window?.to ?? today }}
            />
            {all && (
              <CoverageNote
                held={held}
                amounts={series.data.buckets.map((bucket) => bucket.balance.converted)}
              />
            )}
          </Panel>
          <Panel title={t(all ? 'charts.cashflowInAll' : 'charts.cashflowIn', { currency })}>
            <CashflowBars
              currency={currency}
              all={all ? held : undefined}
              cashflow={cashflow.data}
              bounds={{ from: window?.from ?? series.data.from, to: window?.to ?? today }}
            />
            {all && (
              <CoverageNote
                held={held}
                amounts={cashflow.data.buckets.flatMap((bucket) => [
                  bucket.income.converted,
                  bucket.expense.converted,
                  bucket.net.converted,
                ])}
              />
            )}
          </Panel>
        </>
      )}
    </div>
  )
}

// Under All, `all` holds the currencies held and the bars are Core's converted figures; otherwise one currency's
function CashflowBars({
  currency,
  all,
  cashflow,
  bounds,
}: {
  currency: string
  all: string[] | undefined
  cashflow: Cashflow
  bounds: DateWindow
}) {
  const points = useMemo(
    () => (all ? convertedCashflowOf(cashflow, all) : cashflowOf(cashflow, currency)),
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
  all: string[] | undefined
  today: string
  series: BalanceSeries
  bounds: DateWindow
}) {
  const points = useMemo(
    () => (all ? convertedLineOf(series, all, today) : lineOf(series, currency, today)),
    [series, currency, today, all],
  )
  return <BalanceChartView currency={currency} points={points} bounds={bounds} />
}

// Under a converted chart, what its period leaves out: a converted figure never implies full coverage (§11.4)
function CoverageNote({
  held,
  amounts,
}: {
  held: string[]
  amounts: (ConvertedAmount | null | undefined)[]
}) {
  const { t } = useTranslation()
  const coverage = coverageOf(amounts, held)
  if (coverage === 'full') return null
  return (
    <p className="text-xs font-semibold text-warning">
      {coverage === 'none'
        ? t('charts.notConverted')
        : t('charts.partlyCovered', { currencies: missingFrom(amounts, held).join(' · ') })}
    </p>
  )
}

// "All accounts" or one: one account holds one currency, so it decides the line's
function AccountPicker({
  accounts,
  accountId,
  onPick,
}: {
  accounts: Account[] | undefined
  accountId: string | undefined
  onPick: (accountId: string | undefined) => void
}) {
  const { t } = useTranslation()
  const label = (account: Account) =>
    account.archived ? t('charts.archivedAccount', { name: account.name }) : account.name

  return (
    <MenuPicker
      label={t('charts.account')}
      everything={t('charts.allAccounts')}
      options={accounts?.map((account) => ({ value: account.id, label: label(account) })) ?? []}
      value={accountId}
      onPick={onPick}
    />
  )
}

// "All currencies", converted, or one currency's own figures; the codes are the ones the accounts hold
function CurrencyPicker({
  held,
  currency,
  onPick,
}: {
  held: string[]
  currency: string | undefined
  onPick: (currency: string | undefined) => void
}) {
  const { t } = useTranslation()
  return (
    <MenuPicker
      label={t('statistics.currency')}
      everything={t('charts.allCurrencies')}
      options={held.map((code) => ({ value: code, label: code }))}
      value={currency}
      onPick={onPick}
    />
  )
}

// A menu whose first item, `everything`, stands for no choice (undefined), and whose button names the current one
function MenuPicker({
  label,
  everything,
  options,
  value,
  onPick,
}: {
  label: string
  everything: string
  options: { value: string; label: string }[]
  value: string | undefined
  onPick: (value: string | undefined) => void
}) {
  const current = options.find((option) => option.value === value)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={label}
        className="flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 text-left text-sm font-semibold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-9"
      >
        <span className="min-w-0 flex-1 truncate">{current ? current.label : everything}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onSelect={() => onPick(undefined)}>
          <Check className={cn('size-4', current ? 'invisible' : '')} aria-hidden />
          {everything}
        </DropdownMenuItem>
        {options.map((option) => (
          <DropdownMenuItem key={option.value} onSelect={() => onPick(option.value)}>
            <Check className={cn('size-4', option === current ? '' : 'invisible')} aria-hidden />
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
