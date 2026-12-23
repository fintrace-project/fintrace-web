import { useQuery } from '@tanstack/react-query'
import { api, dataOf, type CategoryKind } from '@/core/api'
import type { DateWindow } from '@/core/charts/windows'
import { browserZone } from '@/core/time-zone'

// Every category of one kind with its own and rolled-up totals over a period, all time when none is given (§11.2),
// every currency converted into the target (4.13c). Under the workspace's key, so every write refreshes it; the
// previous period stays on screen while the next one loads.
export function useCategoryTotals(
  workspaceId: string,
  kind: CategoryKind,
  targetCurrency: string,
  window?: DateWindow,
  // `accountIds`: the accounts picked, or every account when omitted or empty. `only`: the target currency's own
  // operations alone, as the Statistics page shows one currency picked from its menu
  { accountIds, only = false }: { accountIds?: string[]; only?: boolean } = {},
) {
  const { from, to } = window ?? {}
  const accounts = accountIds?.length ? accountIds : undefined
  return useQuery({
    queryKey: ['workspaces', workspaceId, 'category-totals', kind, from, to, accounts, only, targetCurrency],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/categories/totals', {
          params: {
            path: { workspaceId },
            query: {
              kind,
              targetCurrency,
              currency: only ? targetCurrency : undefined,
              from,
              to,
              accountIds: accounts,
              timeZone: browserZone(),
            },
          },
          signal,
        }),
      ),
    // Not across targets: the previous answer's converted figures would show under the new currency's symbol
    placeholderData: (previous, query) => (query?.queryKey.at(-1) === targetCurrency ? previous : undefined),
  })
}
