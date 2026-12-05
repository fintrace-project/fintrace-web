import type { ConvertedAmount } from '@/core/api'

// The browser's ISO 4217 list, which Core's own check (java.util.Currency) agrees with in practice
export interface Currency {
  code: string
  // The narrow symbol, or the code itself where the locale has no symbol of its own
  symbol: string
  name: string
}

function describe(code: string, names: Intl.DisplayNames): Currency {
  const parts = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: code,
    currencyDisplay: 'narrowSymbol',
  }).formatToParts(0)
  const symbol = parts.find((part) => part.type === 'currency')?.value ?? code
  return { code, symbol, name: names.of(code) ?? code }
}

let all: Currency[] | undefined

export function currencies(): Currency[] {
  if (!all) {
    const names = new Intl.DisplayNames(undefined, { type: 'currency' })
    all = Intl.supportedValuesOf('currency')
      .map((code) => describe(code, names))
      .sort((a, b) => a.name.localeCompare(b.name))
  }
  return all
}

// A code the browser does not list (Core accepted it) is still shown rather than dropped
export function currenciesWith(code: string): Currency[] {
  const list = currencies()
  if (!code || list.some((currency) => currency.code === code)) {
    return list
  }
  return [{ code, symbol: code, name: code }, ...list]
}

// "EUR (€)", or just "CHF" where the symbol is the code itself
export const currencyLabel = (currency: Currency) =>
  currency.symbol === currency.code ? currency.code : `${currency.code} (${currency.symbol})`

// The overview's display currency: the one picked, else the workspace's own where an account holds it, else
// the first the accounts hold
export function displayCurrency(
  held: string[],
  picked: string | undefined,
  workspaceCurrency: string,
): string {
  if (picked && held.includes(picked)) return picked
  return held.includes(workspaceCurrency) ? workspaceCurrency : (held[0] ?? workspaceCurrency)
}

// The Charts page's "All currencies": every currency held, converted into the workspace's default (4.13b)
export const ALL = 'all'

// The balance widget's order: by share of the converted total, largest first, so it does not move with the target;
// a currency Core could not convert has no share and goes last. Equal shares keep Core's order (a stable sort).
export function byShare<T extends { currency: string }>(
  rows: T[],
  converted: ConvertedAmount | undefined,
): T[] {
  const shares = new Map(converted?.byCurrency.map((row) => [row.currency, row.share ?? undefined]))
  const shareOf = (row: T) => shares.get(row.currency) ?? -Infinity
  return rows.toSorted((a, b) => (shareOf(a) === shareOf(b) ? 0 : shareOf(b) - shareOf(a)))
}

export function matchesCurrency(currency: Currency, query: string): boolean {
  const q = query.trim().toLowerCase()
  return (
    !q ||
    currency.name.toLowerCase().includes(q) ||
    currency.code.toLowerCase().includes(q) ||
    currency.symbol.toLowerCase().includes(q)
  )
}
