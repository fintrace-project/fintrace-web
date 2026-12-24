import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { isoDate } from '@/core/dates'
import { parsePeriod, periodWindow } from '@/core/periods'
import { countsTransfers, parseIds, statisticsCurrency } from '@/core/statistics-filters'
import { useAccounts, useCurrencyTotals } from '@/hooks/use-accounts'
import { useWorkspace } from '@/hooks/use-workspaces'

// The Statistics page's filters, read from the address by the filter bar and by every tab, so a tab's link keeping
// the query keeps them: `?period=` (this month when absent), `?accounts=` (every account when absent) and
// `?currency=`, what several currencies are converted into (the workspace's when absent)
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
      parseIds(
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
  // Every currency the workspace holds, each a target the figures can be shown in
  const targets = useMemo(() => totals?.byCurrency.map((amount) => amount.currency) ?? [], [totals])
  const held = useMemo(() => {
    if (accountIds.length === 0 || !accounts) return targets
    const chosen = new Set(
      accounts.filter((account) => accountIds.includes(account.id)).map((a) => a.currency),
    )
    return targets.filter((currency) => chosen.has(currency))
  }, [targets, accounts, accountIds])
  const { all, currency } = statisticsCurrency(
    held,
    targets,
    params.get('currency') ?? undefined,
    workspace.defaultCurrency,
  )

  // A filter replaces the entry, so Back leaves the page rather than replaying every tap; `push` is for a step
  // Back should undo, such as drilling into a category
  // Built on the address as it stands, not on `params`: setParams' `previous` is the last render's, so a second filter
  // picked before that render caught up would drop the first (a period lost to an Apply, seen in the browser flows)
  const update = (changes: Record<string, string | undefined>, push = false) => {
    const next = new URLSearchParams(globalThis.location.search)
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined) next.delete(key)
      else next.set(key, value)
    }
    setParams(next, { replace: !push })
  }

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
    targets,
    all,
    currency,
    // `?currency=` as given, the picker's starting target
    target: params.get('currency') ?? undefined,
    defaultCurrency: workspace.defaultCurrency,
    params,
    update,
    ready,
  }
}
