import { useMemo, useState } from 'react'
import type { Account } from '@/core/api'
import { lineOf } from '@/core/charts/windows'
import { addDays, isoDate } from '@/core/dates'
import { useBalanceSeries, type BalanceSeriesRequest } from '@/hooks/use-balance-series'
import { useCashflow } from '@/hooks/use-cashflow'

// The same span on every account card, today included
export const CARD_DAYS = 30

// What an account's card shows over the last CARD_DAYS, all of it Core's: the balance at each day's end, and the
// span's net, the account's transfers counted as money in and out of it (§11.4). Off for an archived account, whose
// card shows neither.
export function useAccountCard(account: Account, enabled: boolean) {
  const [today] = useState(() => isoDate(new Date()))
  const request: BalanceSeriesRequest = {
    granularity: 'DAY',
    from: addDays(today, 1 - CARD_DAYS),
    to: today,
    accountIds: [account.id],
  }
  const series = useBalanceSeries(account.workspaceId, request, enabled)
  const cashflow = useCashflow(account.workspaceId, { ...request, includeTransfers: true }, enabled)

  const balances = useMemo(
    () =>
      series.data ? lineOf(series.data, account.currency, today).map(([, balance]) => balance) : undefined,
    [series.data, account.currency, today],
  )
  const net = cashflow.data
    ? (cashflow.data.totals.net.byCurrency.find((amount) => amount.currency === account.currency)?.total ?? 0)
    : undefined
  return { balances, net }
}
