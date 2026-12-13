import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { isoDate } from '@/core/dates'
import { parsePeriod, periodWindow } from '@/core/periods'
import { countsTransfers, parseAccountIds, statisticsCurrency } from '@/core/statistics-filters'
import { useAccounts, useCurrencyTotals } from '@/hooks/use-accounts'
import { useWorkspace } from '@/hooks/use-workspaces'

// The Statistics page's filters, read from the address by the filter bar and by every tab, so a tab's link keeping
// the query keeps them: `?period=` (this month when absent), `?accounts=` (every account when absent) and
// `?currency=` (All when absent and several are held)
export function useStatisticsFilters() {
  // WorkspaceLayout renders the Statistics page only for a workspace id it has found
  const workspaceId = useParams().workspaceId!
  const workspace = useWorkspace(workspaceId)!
  const [today] = useState(() => isoDate(new Date()))
  const [params, setParams] = useSearchParams()

  const period = parsePeriod(params.get('period'), today)
  const window = periodWindow(period, today)

  const accountsQuery = useAccounts(workspaceId)
  const accounts = accountsQuery.data
  const picked = params.get('accounts')
  const accountIds = useMemo(
    () =>
      parseAccountIds(
        picked,
        accounts?.map((account) => account.id),
      ),
    [picked, accounts],
  )

  // The currencies the selection holds, in the order Core lists the workspace's
  const totalsQuery = useCurrencyTotals(workspaceId)
  const totals = totalsQuery.data
  // Until both are in, the currency rule would see none held and pick one currency's own figures, then switch to All
  // and fetch every figure again; a failed read settles it as well, with what there is
  const settled = (query: { isSuccess: boolean; isError: boolean }) => query.isSuccess || query.isError
  const ready = settled(accountsQuery) && settled(totalsQuery)
  const held = useMemo(() => {
    const all = totals?.byCurrency.map((amount) => amount.currency) ?? []
    if (accountIds.length === 0 || !accounts) return all
    const chosen = new Set(
      accounts.filter((account) => accountIds.includes(account.id)).map((a) => a.currency),
    )
    return all.filter((currency) => chosen.has(currency))
  }, [totals, accounts, accountIds])
  const { all, currency } = statisticsCurrency(
    held,
    params.get('currency') ?? undefined,
    workspace.defaultCurrency,
  )

  // A filter replaces the entry, so Back leaves the page rather than replaying every tap; `push` is for a step
  // Back should undo, such as drilling into a category
  const update = (changes: Record<string, string | undefined>, push = false) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined) next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: !push },
    )

  return {
    workspaceId,
    today,
    period,
    window,
    accounts,
    accountIds,
    // Cashflow counts the one picked account's transfers
    transfers: countsTransfers(accountIds),
    held,
    all,
    currency,
    params,
    update,
    ready,
  }
}
