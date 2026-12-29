import { useQuery } from '@tanstack/react-query'
import { api, dataOf, type Account, type AccountBalance } from '@/core/api'
import { browserZone } from '@/core/time-zone'

// Archived accounts included, in this one query: the pages split them apart, and a write swaps its account in place
export function useAccounts(workspaceId: string) {
  return useQuery({
    queryKey: ['workspaces', workspaceId, 'accounts'],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/accounts', {
          params: { path: { workspaceId }, query: { includeArchived: true } },
          signal,
        }),
      ).items,
  })
}

// One balance per account in its own currency, computed by Core, at the end of `asOf` — today when omitted
export function useAccountBalances(workspaceId: string, asOf?: string) {
  return useQuery({
    queryKey: ['workspaces', workspaceId, 'balances', 'accounts', asOf ?? null],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/balances/accounts', {
          params: { path: { workspaceId }, query: { includeArchived: true, asOf, timeZone: browserZone() } },
          signal,
        }),
      ).balances,
  })
}

// Every account's balance summed per currency by Core, archived accounts included as on the pages, and converted
// into targetCurrency — the workspace's default when omitted — at the end of `asOf`, today when omitted. A new
// target keeps the last figures on screen while it loads, but never another workspace's. `since` asks for each
// figure's change from the end of that day.
export function useCurrencyTotals(
  workspaceId: string,
  targetCurrency?: string,
  asOf?: string,
  since?: string,
  enabled = true,
) {
  return useQuery({
    enabled,
    queryKey: [
      'workspaces',
      workspaceId,
      'balances',
      'currencies',
      targetCurrency ?? null,
      asOf ?? null,
      since ?? null,
    ],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/statistics/balances/currencies', {
          params: {
            path: { workspaceId },
            query: { includeArchived: true, targetCurrency, asOf, since, timeZone: browserZone() },
          },
          signal,
        }),
      ).totals,
    placeholderData: (previous, query) => (query?.queryKey[1] === workspaceId ? previous : undefined),
  })
}

export interface AccountRow {
  account: Account
  balance: AccountBalance | undefined
}

// Accounts and their balances, fetched in parallel and matched by id; the archived ones apart
export function useAccountRows(workspaceId: string, asOf?: string) {
  const accounts = useAccounts(workspaceId)
  const balances = useAccountBalances(workspaceId, asOf)

  let rows: AccountRow[] | undefined
  let archived: AccountRow[] | undefined
  if (accounts.data && balances.data) {
    const balanceOf = new Map(balances.data.map((row) => [row.accountId, row]))
    const all = accounts.data.map((account) => ({ account, balance: balanceOf.get(account.id) }))
    rows = all.filter((row) => !row.account.archived)
    archived = all.filter((row) => row.account.archived)
  }

  return {
    isPending: accounts.isPending || balances.isPending,
    error: accounts.error ?? balances.error,
    retry: () => {
      void accounts.refetch()
      void balances.refetch()
    },
    rows,
    archived,
  }
}
