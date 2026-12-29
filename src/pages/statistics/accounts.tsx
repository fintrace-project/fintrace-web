import { useTranslation } from 'react-i18next'
import { CurrencyRow } from '@/components/balance-widget'
import { ChangeFigure, ChangeLine, type ChangeStart } from '@/components/change-chip'
import { CoverageNote } from '@/components/coverage-note'
import { InitialsAvatar } from '@/components/initials-avatar'
import { LoadError } from '@/components/load-error'
import { Panel, Pending } from '@/components/panel'
import type { Account } from '@/core/api'
import { changeOf } from '@/core/balance-change'
import type { DateWindow } from '@/core/charts/windows'
import { byShare, convertedRow, nothingConverted, uncoveredIn } from '@/core/currencies'
import { formatBalance, formatMoney, formatMonthYear, formatShortDate } from '@/core/format'
import { balancesAsOf, changeStartOf, shownAccounts } from '@/core/statistics-filters'
import { useAccountRows, useCurrencyTotals } from '@/hooks/use-accounts'
import { usePeriodAmounts } from '@/hooks/use-balance-change'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'

const signed = (text: string) => text.replace('-', '−')

// The Statistics page's Accounts tab: every balance at the end of the period, by account in its own currency and,
// under All, by currency with each one's share of the converted whole — all Core's. Ranking accounts against each
// other waits for converted balances per account (4.23's follow-ups).
export function AccountsTab() {
  const { t } = useTranslation()
  const { workspaceId, today, window, accountIds, all, currency } = useStatisticsFilters()
  const asOf = balancesAsOf(window, today)
  const date = formatShortDate(asOf ?? today)
  // The date in the header, as the overview's balance card has it; the sentence for a screen reader
  const when = (
    <span className="text-caption text-muted-foreground">
      <span aria-hidden>{date}</span>
      <span className="sr-only">{t('statistics.accounts.asOf', { date })}</span>
    </span>
  )

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel title={t('statistics.accounts.byAccount')} action={when} className="min-w-0">
        <ByAccount
          workspaceId={workspaceId}
          asOf={asOf}
          window={window}
          accountIds={accountIds}
          currency={all ? undefined : currency}
        />
      </Panel>
      {all && (
        <Panel title={t('statistics.accounts.byCurrency')} action={when} className="min-w-0">
          {accountIds.length > 0 ? (
            // Core totals every account by currency, never a selection of them
            <Pending>{t('statistics.accounts.everyAccount')}</Pending>
          ) : (
            <ByCurrency workspaceId={workspaceId} target={currency} asOf={asOf} window={window} />
          )}
        </Panel>
      )}
    </div>
  )
}

function ByAccount({
  workspaceId,
  asOf,
  window,
  accountIds,
  currency,
}: {
  workspaceId: string
  asOf: string | undefined
  window: DateWindow | undefined
  accountIds: string[]
  currency: string | undefined
}) {
  const { t } = useTranslation()
  const { error, retry, rows, archived } = useAccountRows(workspaceId, asOf)
  if (error) return <LoadError title={t('errors.loadTotals')} error={error} onRetry={retry} />
  if (!rows || !archived) return <Pending>{t('common.loading')}</Pending>

  const shown = shownAccounts([...rows, ...archived], accountIds, currency)
  if (shown.length === 0) return <Pending>{t('statistics.accounts.none')}</Pending>

  return (
    <>
      <p className="-mt-2 text-xs text-muted-foreground">
        {window
          ? t('change.rowsVersus', { date: formatShortDate(changeStartOf(window)) })
          : t('change.rowsSinceFirst')}
      </p>
      <ul className="-mx-2 flex flex-col">
        {shown.map(({ account, balance }) => (
          <li key={account.id}>
            <div className="flex min-h-11 items-center gap-2.5 px-2">
              <InitialsAvatar name={account.name} colorId={account.id} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-semibold">
                  {account.archived ? t('charts.archivedAccount', { name: account.name }) : account.name}
                </span>
                <span className="text-xs text-muted-foreground">{account.currency}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end tabular-nums">
                <span className="text-sm font-bold whitespace-nowrap">{formatBalance(balance)}</span>
                <AccountChange account={account} window={window} />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

// Its own request: Core answers a balance's change per currency, so an account's is that of a selection of one
function AccountChange({ account, window }: { account: Account; window: DateWindow | undefined }) {
  const { currency } = account
  const { amounts } = usePeriodAmounts(account.workspaceId, { window, accountIds: [account.id], currency })
  const change = amounts && changeOf(amounts, currency, false)
  return change ? <ChangeFigure change={change} currency={currency} /> : null
}

// Each currency's own total, its share of the whole converted into `target` and what it is worth in the target, as
// the overview's balance widget shows them
function ByCurrency({
  workspaceId,
  target,
  asOf,
  window,
}: {
  workspaceId: string
  target: string
  asOf: string | undefined
  window: DateWindow | undefined
}) {
  const { t } = useTranslation()
  const totals = useCurrencyTotals(workspaceId, target, asOf)
  const { amounts, from } = usePeriodAmounts(workspaceId, { window, currency: target })
  if (totals.error) {
    return (
      <LoadError title={t('errors.loadTotals')} error={totals.error} onRetry={() => void totals.refetch()} />
    )
  }
  if (!totals.data) return <Pending>{t('common.loading')}</Pending>

  const converted = totals.data.converted ?? undefined
  const change = amounts && converted ? changeOf(amounts, target, true) : null
  const start: ChangeStart | undefined = window
    ? { day: changeStartOf(window) }
    : from
      ? { month: from }
      : undefined

  return (
    <div className="flex flex-col gap-3">
      {converted && (
        <p className="text-2xl leading-none font-extrabold tracking-tight tabular-nums">
          {signed(formatMoney(converted.total, converted.currency))}
        </p>
      )}
      {change ? (
        <ChangeLine change={change} currency={target} start={start} className="-mt-1" />
      ) : (
        // With no converted change to say it, what the rows' own are measured from
        amounts &&
        start && (
          <p className="text-xs text-muted-foreground">
            {'day' in start
              ? t('change.rowsVersus', { date: formatShortDate(start.day) })
              : t('change.rowsSince', { month: formatMonthYear(start.month) })}
          </p>
        )
      )}
      <CoverageNote
        missing={uncoveredIn(totals.data)}
        unavailable={nothingConverted(totals.data)}
        currency={target}
      />
      {/* The overview's rows: each currency's share drawn as its row's bar */}
      <ul className="flex flex-col gap-1">
        {byShare(totals.data.byCurrency, converted).map(({ currency, total }) => (
          <li key={currency}>
            <CurrencyRow
              currency={currency}
              total={total}
              share={convertedRow(converted, currency)}
              target={converted?.currency}
              change={(amounts && changeOf(amounts, currency, false)) ?? undefined}
            />
          </li>
        ))}
      </ul>
      {converted && (
        <p className="text-xs text-muted-foreground">
          {t('totals.ratesAsOf', { date: formatShortDate(converted.ratesAsOf) })}
        </p>
      )}
    </div>
  )
}
