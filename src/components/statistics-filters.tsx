import { AccountsCurrencyPicker } from '@/components/accounts-currency-picker'
import { PeriodPicker } from '@/components/period-bar'
import { periodParam } from '@/core/periods'
import { idsParam } from '@/core/statistics-filters'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'

// The Statistics page's one filter bar, over every tab (4.23): the period, and the accounts and currencies in one
export function StatisticsFilters() {
  const { workspaceId, today, period, accounts, accountIds, targets, target, defaultCurrency, update } =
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
      <AccountsCurrencyPicker
        workspaceId={workspaceId}
        accounts={accounts}
        picked={accountIds}
        target={target && targets.includes(target) ? target : defaultCurrency}
        targets={targets}
        defaultCurrency={defaultCurrency}
        // The workspace's own target is the default, so it leaves the address as an absent one does
        onApply={(ids, picked) =>
          update({ accounts: idsParam(ids), currency: picked === defaultCurrency ? undefined : picked })
        }
      />
    </div>
  )
}
