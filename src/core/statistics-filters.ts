import type { Account } from '@/core/api'
import type { DateWindow } from '@/core/charts/windows'
import { ALL, displayCurrency } from '@/core/currencies'

// The day balances are read at: the period's end, or today while it runs and for all time (undefined, Core's today)
export const balancesAsOf = (window: DateWindow | undefined, today: string) =>
  window && window.to < today ? window.to : undefined

// The accounts a balance list shows: those picked, archived ones only when picked, else every open one; one
// currency's alone when it is picked (`currency` undefined under All)
export function shownAccounts<T extends { account: Account }>(
  rows: T[],
  accountIds: string[],
  currency: string | undefined,
): T[] {
  return rows.filter(
    ({ account }) =>
      (accountIds.length > 0 ? accountIds.includes(account.id) : !account.archived) &&
      (currency === undefined || account.currency === currency),
  )
}

// `?accounts=` or `?categories=`: the ids picked, comma-separated. None means every one; an id the workspace does not
// hold is dropped, so a stale link narrows nothing rather than showing an empty selection
export function parseIds(value: string | null, known: string[] | undefined): string[] {
  const ids = value?.split(',').filter((id) => id !== '') ?? []
  return known ? ids.filter((id) => known.includes(id)) : ids
}

export const idsParam = (ids: string[]) => (ids.length === 0 ? undefined : ids.join(','))

// Whether cashflow counts the selection's transfers as its income and expenses: for exactly one account picked, its
// transfers are money in and out of it; across several they only move it between pockets (§11.4)
export const countsTransfers = (accountIds: string[]) => accountIds.length === 1

// An old Charts address's query in the Statistics page's terms: its one `account` is the `accounts` picked, and with
// no period it showed this year
export function fromChartsQuery(search: string, today: string): string {
  const params = new URLSearchParams(search)
  const account = params.get('account')
  params.delete('account')
  if (account) params.set('accounts', account)
  if (!params.has('period')) params.set('period', today.slice(0, 4))
  return `?${params}`
}

// The old Statistics page was the category breakdown: an address drilled into it or switched to income opens Categories
export const oldStatisticsTab = (search: string) =>
  ['expense', 'income', 'kind'].some((key) => new URLSearchParams(search).has(key)) ? 'categories' : 'summary'

// The currency menu's rule, the Charts page's (4.13b): with several currencies in the selection, All — every one
// converted into the workspace's — unless one is picked, then that currency's own figures; with one, its own. A pick
// the selection no longer holds is All again, so narrowing the accounts never quietly drops a currency's money.
export function statisticsCurrency(
  held: string[],
  picked: string | undefined,
  workspaceCurrency: string,
): { all: boolean; currency: string } {
  const all = held.length > 1 && (picked === undefined || picked === ALL || !held.includes(picked))
  return { all, currency: all ? workspaceCurrency : displayCurrency(held, picked, workspaceCurrency) }
}
