import { Check, ChevronsUpDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PeriodPicker } from '@/components/period-bar'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Account } from '@/core/api'
import { periodParam } from '@/core/periods'
import { accountsParam } from '@/core/statistics-filters'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'
import { cn } from '@/lib/utils'

// The Statistics page's one filter bar, over every tab (4.23)
export function StatisticsFilters() {
  const { workspaceId, today, period, accounts, accountIds, held, all, currency, update } =
    useStatisticsFilters()

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <PeriodPicker
        workspaceId={workspaceId}
        period={period}
        today={today}
        onPick={(next) =>
          update({
            period: next.kind === 'month' && next.month === today.slice(0, 7) ? undefined : periodParam(next),
          })
        }
      />
      <AccountsPicker
        accounts={accounts}
        picked={accountIds}
        onPick={(ids) => update({ accounts: accountsParam(ids) })}
      />
      {/* One currency in the selection is its own: there is nothing to pick */}
      {held.length > 1 && (
        <CurrencyPicker
          held={held}
          currency={all ? undefined : currency}
          // All currencies is the default, so it leaves the address as an absent currency does
          onPick={(value) => update({ currency: value })}
        />
      )}
    </div>
  )
}

const trigger =
  'flex min-h-11 items-center gap-2 rounded-xl border bg-card px-3 text-left text-sm font-semibold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 md:min-h-9'

function Trigger({ label, children }: { label: string; children: ReactNode }) {
  return (
    <DropdownMenuTrigger aria-label={label} className={trigger}>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </DropdownMenuTrigger>
  )
}

// Every account, or any of them ticked; ticking them all is every account again. The menu stays open while
// ticking, so several are picked in one visit.
function AccountsPicker({
  accounts,
  picked,
  onPick,
}: {
  accounts: Account[] | undefined
  picked: string[]
  onPick: (ids: string[]) => void
}) {
  const { t } = useTranslation()
  const name = (account: Account) =>
    account.archived ? t('charts.archivedAccount', { name: account.name }) : account.name
  const only = picked.length === 1 ? accounts?.find((account) => account.id === picked[0]) : undefined
  const toggle = (id: string, on: boolean) => {
    const next = on ? [...picked, id] : picked.filter((other) => other !== id)
    onPick(next.length === accounts?.length ? [] : next)
  }

  return (
    <DropdownMenu>
      <Trigger label={t('statistics.accountsLabel')}>
        {picked.length === 0
          ? t('charts.allAccounts')
          : only
            ? name(only)
            : t('statistics.accountsPicked', { count: picked.length })}
      </Trigger>
      <DropdownMenuContent align="start">
        <DropdownMenuCheckboxItem
          checked={picked.length === 0}
          onSelect={(event) => event.preventDefault()}
          onCheckedChange={() => onPick([])}
        >
          {t('charts.allAccounts')}
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        {accounts?.map((account) => (
          <DropdownMenuCheckboxItem
            key={account.id}
            checked={picked.includes(account.id)}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={(on) => toggle(account.id, on)}
          >
            {name(account)}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// "All currencies", converted, or one currency's own figures; the codes are the ones the selection holds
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
  const everything = t('charts.allCurrencies')

  return (
    <DropdownMenu>
      <Trigger label={t('statistics.currency')}>{currency ?? everything}</Trigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem onSelect={() => onPick(undefined)}>
          <Check className={cn('size-4', currency ? 'invisible' : '')} aria-hidden />
          {everything}
        </DropdownMenuItem>
        {held.map((code) => (
          <DropdownMenuItem key={code} onSelect={() => onPick(code)}>
            <Check className={cn('size-4', code === currency ? '' : 'invisible')} aria-hidden />
            {code}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
