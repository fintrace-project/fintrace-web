import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { AccountsPicker, FilterTrigger } from '@/components/filter-menu'
import { PeriodPicker } from '@/components/period-bar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { periodParam } from '@/core/periods'
import { idsParam } from '@/core/statistics-filters'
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
        workspaceId={workspaceId}
        accounts={accounts}
        picked={accountIds}
        onPick={(ids) => update({ accounts: idsParam(ids) })}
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
      <FilterTrigger label={t('statistics.currency')}>{currency ?? everything}</FilterTrigger>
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
