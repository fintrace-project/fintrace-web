import type { CurrencyAmounts } from '@/core/api'

export interface BalanceChange {
  amount: number
  // Absent when the balance started at zero
  ratio: number | undefined
}

// Core's change of every currency converted, or of one currency's own balance; null when it gives none or nothing
// moved, which is not worth a figure
export function changeOf(
  amounts: CurrencyAmounts,
  currency: string,
  converted: boolean,
): BalanceChange | null {
  const figure = converted
    ? amounts.converted
    : amounts.byCurrency.find((amount) => amount.currency === currency)
  if (!figure?.change) return null
  return { amount: figure.change, ratio: figure.changeRatio ?? undefined }
}
