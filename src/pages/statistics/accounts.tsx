import { useTranslation } from 'react-i18next'
import { CurrencyRow } from '@/components/balance-widget'
import { CoverageNote } from '@/components/coverage-note'
import { InitialsAvatar } from '@/components/initials-avatar'
import { LoadError } from '@/components/load-error'
import { Panel, Pending } from '@/components/panel'
import { byShare, nothingConverted, uncoveredIn } from '@/core/currencies'
import { formatBalance, formatMoney, formatShortDate } from '@/core/format'
import { balancesAsOf, shownAccounts } from '@/core/statistics-filters'
import { useAccountRows, useCurrencyTotals } from '@/hooks/use-accounts'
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
            <ByCurrency workspaceId={workspaceId} target={currency} asOf={asOf} />
          )}
        </Panel>
      )}
    </div>
  )
}

function ByAccount({
  workspaceId,
  asOf,
  accountIds,
  currency,
}: {
  workspaceId: string
  asOf: string | undefined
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
            <span className="text-sm font-bold whitespace-nowrap tabular-nums">{formatBalance(balance)}</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

// Each currency's own total, its share of the whole converted into `target` and what it is worth in the target, as
// the overview's balance widget shows them
function ByCurrency({
  workspaceId,
  target,
  asOf,
}: {
  workspaceId: string
  target: string
  asOf: string | undefined
}) {
  const { t } = useTranslation()
  const totals = useCurrencyTotals(workspaceId, target, asOf)
  if (totals.error) {
    return (
      <LoadError title={t('errors.loadTotals')} error={totals.error} onRetry={() => void totals.refetch()} />
    )
  }
  if (!totals.data) return <Pending>{t('common.loading')}</Pending>

  const converted = totals.data.converted ?? undefined

  return (
    <div className="flex flex-col gap-3">
      {converted && (
        <p className="text-2xl leading-none font-extrabold tracking-tight tabular-nums">
          {signed(formatMoney(converted.total, converted.currency))}
        </p>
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
              share={converted?.byCurrency.find((row) => row.currency === currency)}
              target={converted?.currency}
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
