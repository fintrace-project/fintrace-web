import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { api, dataOf } from '@/core/api'
import { yearOfMonths, type DateWindow } from '@/core/charts/windows'
import { isoDate } from '@/core/dates'
import { yearsOf } from '@/core/heatmap'
import type { BalanceSeriesRequest } from '@/hooks/use-balance-series'

// Omitted, Core starts at the selection's first income or expense, never an anchor or a transfer (§11.4)
export type CashflowRequest = BalanceSeriesRequest

// Income, expense, net and the operations per currency in each bucket, and the period's totals, all Core's.
// Under the workspace's key, so every write refreshes it.
export function useCashflow(
  workspaceId: string,
  { granularity, from, to, accountId, targetCurrency }: CashflowRequest,
) {
  return useQuery({
    queryKey: ['workspaces', workspaceId, 'cashflow', granularity, from, to, accountId, targetCurrency],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/cashflow', {
          params: {
            path: { workspaceId },
            query: {
              granularity,
              from,
              to,
              accountIds: accountId ? [accountId] : undefined,
              targetCurrency,
            },
          },
          signal,
        }),
      ),
    // The previous answer stays on screen while the next loads, but not across targets: its converted figures would
    // show under the new currency's symbol
    placeholderData: (previous, query) => (query?.queryKey.at(-1) === targetCurrency ? previous : undefined),
  })
}

// The overview's year by month, read by its expenses panel and by its month card: one request, the card taking
// the last bucket. Both pass the same target, or the two would be two requests.
export function useYearOfMonths(workspaceId: string, targetCurrency: string) {
  const [today] = useState(() => isoDate(new Date()))
  const window = useMemo(() => yearOfMonths(today), [today])
  const cashflow = useCashflow(workspaceId, {
    granularity: 'MONTH',
    from: window.from,
    to: today,
    targetCurrency,
  })
  return { cashflow, window }
}

// The heatmap's days, one bucket each, for a period of at most 366 days (4.20); under the workspace's key with
// the rest, so a write recolours it
export function useDailyCashflow(workspaceId: string, window: DateWindow, targetCurrency: string) {
  return useCashflow(workspaceId, { granularity: 'DAY', from: window.from, to: window.to, targetCurrency })
}

// The years the heatmap can show: one yearly cashflow over the whole history
export function useCashflowYears(workspaceId: string) {
  const yearly = useCashflow(workspaceId, { granularity: 'YEAR' })
  const years = useMemo(() => (yearly.data ? yearsOf(yearly.data) : undefined), [yearly.data])
  return { ...yearly, years }
}
