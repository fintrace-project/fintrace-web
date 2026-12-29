import type { ConvertedAmount, CurrencyAmounts } from '@/core/api'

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

// A currency's converted figure, its share left out when some balances are debts and others are not: against a net
// total a share runs past 100%, or turns negative for the savings, and says nothing
export function convertedRow(converted: ConvertedAmount | undefined, currency: string) {
  const row = converted?.byCurrency.find((each) => each.currency === currency)
  const mixed =
    converted?.byCurrency.some((each) => each.total > 0) &&
    converted.byCurrency.some((each) => each.total < 0)
  return row && mixed ? { ...row, share: null } : row
}

// What the figures leave out: each one's own currencies with money that Core could not convert, judged per figure
// rather than against every held currency, since a category row holds only its own (4.13c). A zero leaves nothing
// out, though Core sends one for every quiet currency and needs a rate even for it.
export function uncoveredIn(...figures: CurrencyAmounts[]): string[] {
  const left = figures.flatMap(({ byCurrency, converted }) =>
    byCurrency
      .filter((amount) => amount.total !== 0 && !converted?.coveredCurrencies.includes(amount.currency))
      .map((amount) => amount.currency),
  )
  return [...new Set(left)]
}

// Core converted nothing of a figure that holds money. An empty figure has `converted` null too, but there was
// nothing to convert, so it is not this.
export const nothingConverted = (figure: CurrencyAmounts) =>
  !figure.converted && figure.byCurrency.some((amount) => amount.total !== 0)

export interface UsedRate {
  currency: string
  rate: number
  // The oldest rate behind the figure it was read from (§11.4, D8)
  asOf: string
}

// The rate Core used for each currency, read from the last figure that converted it — a series' latest bucket.
// Core's rate is the effective one: a sum's is the average of its days' (D7), and a zero has none.
export function ratesIn(figures: CurrencyAmounts[], currencies: string[]): UsedRate[] {
  return currencies.flatMap((currency) => {
    for (const { converted } of figures.toReversed()) {
      const rate = converted?.byCurrency.find((row) => row.currency === currency)?.rate
      if (converted && rate != null) return [{ currency, rate, asOf: converted.ratesAsOf }]
    }
    return []
  })
}

// The other currencies whose money Core converted into `currency` for any of the figures: a currency held with
// nothing in the period converts its zero, which changes nothing and does not count
export function convertedOthers(figures: CurrencyAmounts[], currency: string): string[] {
  const others = figures.flatMap(({ byCurrency, converted }) =>
    byCurrency
      .filter(
        (amount) =>
          amount.currency !== currency &&
          amount.total !== 0 &&
          !!converted?.coveredCurrencies.includes(amount.currency),
      )
      .map((amount) => amount.currency),
  )
  return [...new Set(others)]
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
