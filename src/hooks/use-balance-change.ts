import type { CurrencyAmounts } from '@/core/api'
import { changeOf, type BalanceChange } from '@/core/balance-change'
import type { DateWindow } from '@/core/charts/windows'
import { useCurrencyTotals } from '@/hooks/use-accounts'
import { useBalanceSeries } from '@/hooks/use-balance-series'

const covered = (amounts: CurrencyAmounts) => amounts.converted?.coveredCurrencies.length ?? 0

// The headline's change over the window, in its currency: undefined while loading, null when Core has none to give.
// `headline` is the totals the panel's figure is read from.
export function useBalanceChange(
  workspaceId: string,
  currency: string,
  window: DateWindow,
  {
    wholeHistory,
    enabled,
    headline,
  }: { wholeHistory: boolean; enabled: boolean; headline?: CurrencyAmounts },
): BalanceChange | null | undefined {
  const since = useCurrencyTotals(workspaceId, currency, undefined, window.from, enabled && !wholeHistory)
  const history = usePeriodAmounts(workspaceId, { currency }, enabled && wholeHistory)

  if (wholeHistory ? history.error : since.error) return null
  // A placeholder is another window's change, never to stand beside this one's date
  const amounts = wholeHistory ? history.amounts : since.isPlaceholderData ? undefined : since.data
  if (!headline || !amounts) return undefined

  // A currency without a rate on the first day is left out of the change, though the headline counts it
  if (covered(amounts) < covered(headline)) return null
  return changeOf(amounts, currency, !!headline.converted)
}

// The balances at a period's end, each with its change over the period, for a whole month, year or all time (no
// window). By month, whatever the chart draws: weeks would widen a year's start to a Monday. With no window Core
// measures from the first active day's close, so the initial amounts are not growth (§11.4); `from` is that month.
export function usePeriodAmounts(
  workspaceId: string,
  { window, accountIds, currency }: { window?: DateWindow; accountIds?: string[]; currency: string },
  enabled = true,
): { amounts: CurrencyAmounts | undefined; from: string | undefined; error: Error | null } {
  const { data, isPlaceholderData, error } = useBalanceSeries(
    workspaceId,
    { granularity: 'MONTH', from: window?.from, to: window?.to, accountIds, targetCurrency: currency },
    enabled,
  )
  // Another period's or account's change, never to stand beside this one's
  const own = isPlaceholderData ? undefined : data
  return { amounts: own?.totals, from: own?.from, error }
}
