import { useQuery } from '@tanstack/react-query'
import { api, dataOf, type Granularity } from '@/core/api'
import { browserZone } from '@/core/time-zone'

export interface BalanceSeriesRequest {
  granularity: Granularity
  // Omitted, Core starts at the selection's first activity and ends today (§11.4)
  from?: string
  to?: string
  // The accounts picked, or every account when omitted or empty
  accountIds?: string[]
  // What `converted` is in; Core's default is the workspace's currency
  targetCurrency?: string
}

// The balance per currency at each bucket's end, computed by Core. Under the workspace's key, so every write
// refreshes it; the previous series stays on screen while a new granularity or window loads.
export function useBalanceSeries(
  workspaceId: string,
  { granularity, from, to, accountIds, targetCurrency }: BalanceSeriesRequest,
  enabled = true,
) {
  const accounts = accountIds?.length ? accountIds : undefined
  return useQuery({
    enabled,
    queryKey: [
      'workspaces',
      workspaceId,
      'balances',
      'series',
      granularity,
      from,
      to,
      accounts,
      targetCurrency,
    ],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/balances/series', {
          params: {
            path: { workspaceId },
            query: {
              granularity,
              from,
              to,
              accountIds: accounts,
              targetCurrency,
              timeZone: browserZone(),
            },
          },
          signal,
        }),
      ),
    // Not across targets, as the cashflow's
    placeholderData: (previous, query) => (query?.queryKey.at(-1) === targetCurrency ? previous : undefined),
  })
}
