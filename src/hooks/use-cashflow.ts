import {
  queryOptions,
  useQueries,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { api, dataOf, type Cashflow, type CurrencyAmounts } from '@/core/api'
import { yearOfMonths, type DateWindow } from '@/core/charts/windows'
import { isoDate } from '@/core/dates'
import { browserZone } from '@/core/time-zone'
import { heatmapWindow, yearsOf } from '@/core/heatmap'
import type { BalanceSeriesRequest } from '@/hooks/use-balance-series'

// Omitted, Core starts at the selection's first income or expense, never an anchor or a transfer (§11.4)
export interface CashflowRequest extends BalanceSeriesRequest {
  // With exactly one account in `accountIds`, its transfers in count as income and out as expenses (§11.4)
  includeTransfers?: boolean
  // Each with its whole subtree, as the feed's filter; transfers have no category and are left out (§11.4)
  categoryIds?: string[]
}

// Income, expense, net and the operations per currency in each bucket, and the period's totals, all Core's.
// Under the workspace's key, so every write refreshes it.
export function useCashflow(workspaceId: string, request: CashflowRequest, enabled = true) {
  return useQuery({ ...cashflowQuery(workspaceId, request), enabled })
}

function cashflowQuery(
  workspaceId: string,
  { granularity, from, to, accountIds, categoryIds, targetCurrency, includeTransfers }: CashflowRequest,
) {
  const accounts = accountIds?.length ? accountIds : undefined
  const categories = categoryIds?.length ? categoryIds : undefined
  // Sent only when asked for, so every other request stays as it was
  const transfers = includeTransfers || undefined
  return queryOptions({
    // The target stays last: the placeholder below reads it there
    queryKey: [
      'workspaces',
      workspaceId,
      'cashflow',
      granularity,
      from,
      to,
      accounts,
      categories,
      transfers,
      targetCurrency,
    ],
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
              categoryIds: categories,
              targetCurrency,
              includeTransfers: transfers,
              timeZone: browserZone(),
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

// Each day's expenses for the feed's day headers, a calendar year a request: a filtered feed can span more days than
// Core's 2000 buckets, and the heatmap asks for the same years. Days after today are not asked for: Core counts none.
export function useDaySpending(
  workspaceId: string,
  days: string[],
  today: string,
  targetCurrency: string | undefined,
  { accountIds, categoryIds }: Pick<CashflowRequest, 'accountIds' | 'categoryIds'>,
  enabled: boolean,
) {
  // No queries rather than disabled ones, which would still answer the workspace's figures from the cache
  const asked = enabled && targetCurrency !== undefined ? days.filter((day) => day <= today) : []
  const years = [...new Set(asked.map((day) => Number(day.slice(0, 4))))]
  return useQueries({
    queries: years.map((year) => ({
      ...cashflowQuery(workspaceId, {
        granularity: 'DAY',
        ...heatmapWindow(year, today),
        accountIds,
        categoryIds,
        targetCurrency,
      }),
      // Another filter's totals must not stand over this one's rows while it loads
      placeholderData: undefined,
    })),
    combine: spendingByDay,
  })
}

function spendingByDay(results: UseQueryResult<Cashflow>[]) {
  const byDay = new Map<string, CurrencyAmounts>()
  results.forEach(({ data }) => data?.buckets.forEach(({ start, expense }) => byDay.set(start, expense)))
  return { byDay, loading: results.some((result) => result.isLoading) }
}

// The years the heatmap can show: one yearly cashflow over the whole history
export function useCashflowYears(workspaceId: string) {
  const yearly = useCashflow(workspaceId, { granularity: 'YEAR' })
  const years = useMemo(() => (yearly.data ? yearsOf(yearly.data) : undefined), [yearly.data])
  return { ...yearly, years }
}
