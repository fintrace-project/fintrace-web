import { useQuery } from '@tanstack/react-query'
import { api, dataOf, type CategoryKind } from '@/core/api'
import type { DateWindow } from '@/core/charts/windows'

// Every category of one kind with its own and rolled-up totals over a period, all time when none is given (§11.2),
// every currency converted into the target (4.13c). Under the workspace's key, so every write refreshes it; the
// previous period stays on screen while the next one loads.
export function useCategoryTotals(
  workspaceId: string,
  kind: CategoryKind,
  targetCurrency: string,
  window?: DateWindow,
) {
  const { from, to } = window ?? {}
  return useQuery({
    queryKey: ['workspaces', workspaceId, 'category-totals', kind, from, to, targetCurrency],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/categories/totals', {
          params: { path: { workspaceId }, query: { kind, targetCurrency, from, to } },
          signal,
        }),
      ),
    // Not across targets: the previous answer's converted figures would show under the new currency's symbol
    placeholderData: (previous, query) => (query?.queryKey.at(-1) === targetCurrency ? previous : undefined),
  })
}
