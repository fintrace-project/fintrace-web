import { Check, ChevronsUpDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useSearchParams } from 'react-router'
import { BalanceChartView, CashflowChartView } from '@/components/balance-chart'
import { LoadError } from '@/components/load-error'
import { PageHeader } from '@/components/page-header'
import { Panel } from '@/components/panel'
import { Chips, PeriodPicker } from '@/components/period-bar'
import { PeriodSummary } from '@/components/period-summary'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Account, BalanceSeries, Cashflow } from '@/core/api'
import { cashflowOf, granularityFor, lineOf, type DateWindow } from '@/core/charts/windows'
import { displayCurrency } from '@/core/currencies'
import { isoDate } from '@/core/dates'
import { parsePeriod, periodParam, periodWindow, type Period } from '@/core/periods'
import { useAccounts, useCurrencyTotals } from '@/hooks/use-accounts'
import { useBalanceSeries } from '@/hooks/use-balance-series'
import { useCashflow } from '@/hooks/use-cashflow'
import { useWorkspace } from '@/hooks/use-workspaces'
import { cn } from '@/lib/utils'

// One currency's balance line and, in a panel of its own, its income and expense bars, over a period picked as on
// the Statistics page. Everything shown is in the URL, so a reload or a link shows the same charts: `?period=`
// (this year when absent), `?currency=`, `?account=`.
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
  const held = useCurrencyTotals(workspaceId).data?.byCurrency.map((amount) => amount.currency) ?? []
  const currency =
    account?.currency ?? displayCurrency(held, params.get('currency') ?? undefined, workspace.defaultCurrency)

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
          <Chips
            label={t('statistics.currency')}
            options={held.map((code) => ({ value: code, label: code }))}
            value={currency}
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
          <PeriodSummary totals={cashflow.data.totals} currency={currency} />
          {/* One time axis for both: the period, or for all time from the balance's first activity to today */}
          <Panel title={t('charts.balanceIn', { currency })}>
            <BalanceLine
              currency={currency}
              today={today}
              series={series.data}
              bounds={{ from: window?.from ?? series.data.from, to: window?.to ?? today }}
            />
          </Panel>
          <Panel title={t('charts.cashflowIn', { currency })}>
            <CashflowBars
              currency={currency}
              cashflow={cashflow.data}
              bounds={{ from: window?.from ?? series.data.from, to: window?.to ?? today }}
            />
          </Panel>
        </>
      )}
    </div>
  )
}

function CashflowBars({
  currency,
  cashflow,
  bounds,
}: {
  currency: string
  cashflow: Cashflow
  bounds: DateWindow
}) {
  const points = useMemo(() => cashflowOf(cashflow, currency), [cashflow, currency])
  return <CashflowChartView currency={currency} points={points} bounds={bounds} />
}

function BalanceLine({
  currency,
  today,
  series,
  bounds,
}: {
  currency: string
  today: string
  series: BalanceSeries
  bounds: DateWindow
}) {
  const points = useMemo(() => lineOf(series, currency, today), [series, currency, today])
  return <BalanceChartView currency={currency} points={points} bounds={bounds} />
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
  const current = accounts?.find((account) => account.id === accountId)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('charts.account')}
        className="flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 text-left text-sm font-semibold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-9"
      >
        <span className="min-w-0 flex-1 truncate">{current ? label(current) : t('charts.allAccounts')}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onSelect={() => onPick(undefined)}>
          <Check className={cn('size-4', accountId ? 'invisible' : '')} aria-hidden />
          {t('charts.allAccounts')}
        </DropdownMenuItem>
        {accounts?.map((account) => (
          <DropdownMenuItem key={account.id} onSelect={() => onPick(account.id)}>
            <Check className={cn('size-4', account.id === accountId ? '' : 'invisible')} aria-hidden />
            {label(account)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
