import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { AccountMenu, RestoreButton } from '@/components/account-actions'
import { EntityIcon } from '@/components/entity-icon'
import { Pending } from '@/components/panel'
import { CreateAccountDialog } from '@/components/create-account-dialog'
import { LoadError } from '@/components/load-error'
import { Sparkline } from '@/components/sparkline'
import type { Workspace } from '@/core/api'
import { formatBalance, formatCompactMoney, formatMoney } from '@/core/format'
import { cn } from '@/lib/utils'
import { useAccountRows, type AccountRow } from '@/hooks/use-accounts'
import { CARD_DAYS, useAccountCard } from '@/hooks/use-account-card'

// A workspace's accounts as cards with their controls, for the Accounts page and the new-workspace wizard.
// `linked` false keeps a tap on a card where it is, as the wizard needs
export function AccountsPanel({ workspace, linked }: { workspace: Workspace; linked: boolean }) {
  // Core refuses every write to an archived workspace, and one mid-import
  const writable = workspace.status === 'NEW' || workspace.status === 'ACTIVE'
  const { isPending, error, retry, rows, archived } = useAccountRows(workspace.id)
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-6">
      {error ? (
        <LoadError title={t('errors.loadAccounts')} error={error} onRetry={retry} />
      ) : isPending || !rows || !archived ? (
        <Pending>{t('common.loading')}</Pending>
      ) : (
        <>
          {rows.length === 0 && <Pending>{t('accounts.empty')}</Pending>}
          <section aria-label={t('sections.accounts')} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((row) => (
              <AccountCard key={row.account.id} row={row} linked={linked}>
                {writable && <AccountMenu account={row.account} />}
              </AccountCard>
            ))}
            {writable && <CreateAccountDialog workspace={workspace} />}
          </section>
          {archived.length > 0 && (
            <section aria-labelledby="archived-accounts" className="flex flex-col gap-3">
              <h2 id="archived-accounts" className="text-base font-bold">
                {t('accounts.archived.title')}
              </h2>
              <Pending>{t('accounts.archived.text')}</Pending>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {archived.map((row) => (
                  <AccountCard key={row.account.id} row={row} linked={linked} muted>
                    {writable && <RestoreButton account={row.account} />}
                  </AccountCard>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}

// The children are the card's controls, absent where the workspace takes no writes
function AccountCard({
  row: { account, balance },
  linked = true,
  muted = false,
  children,
}: {
  row: AccountRow
  linked?: boolean
  muted?: boolean
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const { balances, net } = useAccountCard(account, !muted)
  // The arrow carries the sign, so the figure is shown as a magnitude
  const change = formatMoney(Math.abs(net ?? 0), account.currency)
  const label = { name: account.name, currency: account.currency, balance: formatBalance(balance) }
  return (
    <div
      className={cn(
        'relative isolate flex min-w-0 flex-col gap-3.5 overflow-hidden rounded-2xl border bg-card p-5',
        muted && 'bg-card/50',
      )}
    >
      {balances && <Sparkline values={balances} colorId={account.id} className="absolute inset-0 -z-10" />}
      <div className="flex items-start justify-between gap-2">
        <EntityIcon entity={account} className={cn('size-10 text-sm', muted && 'grayscale')} />
        {!muted && <div className="relative z-10">{children}</div>}
      </div>
      <span className="flex min-w-0 flex-col gap-0.5">
        {/* The link's area stretches over the card; the card's controls sit above it */}
        {!linked ? (
          <span className="truncate text-row font-bold">{account.name}</span>
        ) : (
          <Link
            to={`/w/${account.workspaceId}/accounts/${account.id}`}
            aria-label={
              !net
                ? t('accounts.card.label', label)
                : t(net > 0 ? 'accounts.card.labelUp' : 'accounts.card.labelDown', {
                    ...label,
                    amount: change,
                    count: CARD_DAYS,
                  })
            }
            className="truncate text-row font-bold after:absolute after:inset-0 after:rounded-2xl"
          >
            {account.name}
          </Link>
        )}
        <span className="text-xs text-muted-foreground">{account.currency}</span>
      </span>
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className={cn('text-2xl font-extrabold tracking-tight', muted && 'text-muted-foreground')}>
          {formatBalance(balance)}
        </span>
        {!!net && (
          <span
            aria-hidden
            className={cn(
              'flex h-6.5 items-center gap-1 rounded-full border bg-card/85 px-2.5 text-xs whitespace-nowrap',
              net > 0 ? 'text-positive' : 'text-negative',
            )}
          >
            {net > 0 ? '▲' : '▼'}
            <b className="font-bold">{formatCompactMoney(Math.abs(net), account.currency)}</b>
          </span>
        )}
      </span>
      {muted && <div className="relative z-10">{children}</div>}
    </div>
  )
}
