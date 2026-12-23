import { useQuery } from '@tanstack/react-query'
import { api, dataOf, type CategoryKind } from '@/core/api'
import type { DateWindow } from '@/core/charts/windows'
import { browserZone } from '@/core/time-zone'

// The largest top-level categories of one kind over a period — all time when none is given — every currency
// converted into the target and ranked by Core, the rest as Core's `other` (3.8c, 4.13c). With `only`, the target
// currency's own operations alone, ranked among themselves: what a list falls back to when nothing converted, since
// Core then ranks across currencies unconverted. Under the workspace's key, so every write refreshes it; the
// previous period stays on screen while the next loads, but not across targets.
export function useTopCategories(
  workspaceId: string,
  kind: CategoryKind,
  targetCurrency: string,
  limit: number,
  window?: DateWindow,
  {
    only = false,
    enabled = true,
    accountIds,
  }: { only?: boolean; enabled?: boolean; accountIds?: string[] } = {},
) {
  const { from, to } = window ?? {}
  const accounts = accountIds?.length ? accountIds : undefined
  return useQuery({
    queryKey: [
      'workspaces',
      workspaceId,
      'top-categories',
      kind,
      limit,
      from,
      to,
      only,
      accounts,
      targetCurrency,
    ],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/categories/top', {
          params: {
            path: { workspaceId },
            query: {
              kind,
              targetCurrency,
              currency: only ? targetCurrency : undefined,
              limit,
              from,
              to,
              accountIds: accounts,
              timeZone: browserZone(),
            },
          },
          signal,
        }),
      ),
    placeholderData: (previous, query) => (query?.queryKey.at(-1) === targetCurrency ? previous : undefined),
    enabled,
  })
}
