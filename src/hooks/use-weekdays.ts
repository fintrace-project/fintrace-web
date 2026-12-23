import { useQuery } from '@tanstack/react-query'
import { api, dataOf } from '@/core/api'
import type { DateWindow } from '@/core/charts/windows'
import { browserZone } from '@/core/time-zone'

// Each weekday's average spending over a period, quiet days at zero, and with `day` that day against its weekday's
// average — all Core's (3.16). With no window, Core starts at the selection's first income or expense and stops at
// today. Under the workspace's key, so every write refreshes it; no placeholder, so a newly picked day never shows
// the last one's figure.
export function useWeekdays(
  workspaceId: string,
  window: DateWindow | undefined,
  targetCurrency: string,
  { accountIds, day, enabled = true }: { accountIds?: string[]; day?: string; enabled?: boolean } = {},
) {
  const { from, to } = window ?? {}
  const accounts = accountIds?.length ? accountIds : undefined
  return useQuery({
    queryKey: ['workspaces', workspaceId, 'weekdays', from, to, accounts, day, targetCurrency],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/weekdays', {
          params: {
            path: { workspaceId },
            query: { from, to, accountIds: accounts, targetCurrency, day, timeZone: browserZone() },
          },
          signal,
        }),
      ),
    enabled,
  })
}
