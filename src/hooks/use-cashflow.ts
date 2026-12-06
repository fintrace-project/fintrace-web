import {
  queryOptions,
  useQueries,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { api, dataOf, type Cashflow } from '@/core/api'
import { yearOfMonths, type DateWindow } from '@/core/charts/windows'
import { isoDate } from '@/core/dates'
import { heatmapWindow, yearsOf } from '@/core/heatmap'
import type { BalanceSeriesRequest } from '@/hooks/use-balance-series'

// Omitted, Core starts at the selection's first income or expense, never an anchor or a transfer (§11.4)
export type CashflowRequest = BalanceSeriesRequest

// Income, expense, net and the operations per currency in each bucket, and the period's totals, all Core's.
// Under the workspace's key, so every write refreshes it.
export function useCashflow(workspaceId: string, request: CashflowRequest, enabled = true) {
  return useQuery({ ...cashflowQuery(workspaceId, request), enabled })
}

function cashflowQuery(
  workspaceId: string,
  { granularity, from, to, accountIds, targetCurrency }: CashflowRequest,
) {
  const accounts = accountIds?.length ? accountIds : undefined
  return queryOptions({
    queryKey: ['workspaces', workspaceId, 'cashflow', granularity, from, to, accounts, targetCurrency],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/cashflow', {
          params: {
            path: { workspaceId },
            query: {
              granularity,
              from,
              to,
              accountIds: accounts,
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
export function useDailyCashflow(
  workspaceId: string,
  window: DateWindow,
  targetCurrency: string,
  accountIds?: string[],
  enabled = true,
) {
  return useQuery({
    ...cashflowQuery(workspaceId, {
      granularity: 'DAY',
      from: window.from,
      to: window.to,
      accountIds,
      targetCurrency,
    }),
    enabled,
  })
}

// The heatmap's whole history: Core answers at most 2000 buckets, so the days come a calendar year a request, oldest
// first, and the totals from one yearly request over the history, which also names the years
export function useHistoryCashflow(
  workspaceId: string,
  today: string,
  targetCurrency: string,
  accountIds: string[] | undefined,
  enabled: boolean,
) {
  const yearly = useQuery({
    ...cashflowQuery(workspaceId, { granularity: 'YEAR', accountIds, targetCurrency }),
    enabled,
  })
  const years = useMemo(() => (yearly.data ? yearsOf(yearly.data).toReversed() : []), [yearly.data])
  const daily = useQueries({
    queries: years.map((year) => ({
      ...cashflowQuery(workspaceId, {
        granularity: 'DAY',
        ...heatmapWindow(year, today),
        accountIds,
        targetCurrency,
      }),
      enabled,
    })),
    combine: everyYear,
  })
  const client = useQueryClient()
  return {
    totals: yearly.data,
    years,
    days: yearly.data ? daily.days : undefined,
    error: yearly.error ?? daily.error,
    refetch: () => void client.refetchQueries({ queryKey: ['workspaces', workspaceId, 'cashflow'] }),
  }
}

// Every year's days once all are in, so no year is drawn on another's scale. Outside the hook, so its identity holds
// and TanStack hands back the same result until a year's changes: what is memoised over it holds too.
function everyYear(results: UseQueryResult<Cashflow>[]) {
  return {
    days: results.every((result) => result.data) ? results.map((result) => result.data!) : undefined,
    error: results.find((result) => result.error)?.error ?? null,
  }
}

// The years the heatmap can show: one yearly cashflow over the whole history
export function useCashflowYears(workspaceId: string) {
  const yearly = useCashflow(workspaceId, { granularity: 'YEAR' })
  const years = useMemo(() => (yearly.data ? yearsOf(yearly.data) : undefined), [yearly.data])
  return { ...yearly, years }
}
