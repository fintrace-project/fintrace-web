import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { CurrencyAmounts, WorkspaceFeedItem } from '@/core/api'
import { feedDays, spentIn, spentOnScreen } from './feed-rows'

const row = (id: string, occurredAt: string) => ({ id, occurredAt })

describe('the feed by day, read in New York', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'America/New_York')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test("a row written in Tokyo groups on its own date, not the reader's", () => {
    // 01:00 in Tokyo on 15 March is still the 14th in New York
    const days = feedDays([row('a', '2026-03-15T01:00:00+09:00')])

    expect(days).toEqual([{ day: '2026-03-15', items: [row('a', '2026-03-15T01:00:00+09:00')] }])
  })

  test('a date brought back by a row at another offset rejoins its panel', () => {
    // Newest instant first: New York's 23:00 on the 14th falls between two Tokyo rows of the 15th
    const days = feedDays([
      row('tokyo-late', '2026-03-15T14:00:00+09:00'),
      row('new-york', '2026-03-14T23:00:00-04:00'),
      row('tokyo-early', '2026-03-15T11:00:00+09:00'),
    ])

    expect(days.map(({ day, items }) => [day, items.map((each) => each.id)])).toEqual([
      ['2026-03-15', ['tokyo-late', 'tokyo-early']],
      ['2026-03-14', ['new-york']],
    ])
  })
})

describe("a day's spending from Core", () => {
  const converted = (total: number, coveredCurrencies: string[]): CurrencyAmounts['converted'] => ({
    currency: 'EUR',
    total,
    coveredCurrencies,
    ratesAsOf: '2026-12-30',
    byCurrency: [],
  })

  test('is one figure in the target currency', () => {
    const byCurrency = [
      { currency: 'EUR', total: 357 },
      { currency: 'USD', total: 123 },
    ]

    expect(spentIn({ byCurrency, converted: converted(461.5, ['EUR', 'USD']) })).toEqual([
      { currency: 'EUR', amount: 461.5 },
    ])
  })

  test('stays per currency when a rate is missing, never a partial total', () => {
    const byCurrency = [
      { currency: 'EUR', total: 357 },
      { currency: 'RSD', total: 500 },
    ]
    const own = [
      { currency: 'EUR', amount: 357 },
      { currency: 'RSD', amount: 500 },
    ]

    expect(spentIn({ byCurrency, converted: converted(357, ['EUR']) })).toEqual(own)
    expect(spentIn({ byCurrency, converted: null })).toEqual(own)
  })

  test('a quiet currency without a rate hides nothing', () => {
    const byCurrency = [
      { currency: 'EUR', total: 10 },
      { currency: 'RSD', total: 0 },
    ]

    expect(spentIn({ byCurrency, converted: converted(10, ['EUR']) })).toEqual([
      { currency: 'EUR', amount: 10 },
    ])
  })

  test('is nothing on a day without expenses', () => {
    expect(
      spentIn({ byCurrency: [{ currency: 'EUR', total: 0 }], converted: converted(0, ['EUR']) }),
    ).toEqual([])
  })
})

test("a day's spending from the rows counts expenses alone, per currency", () => {
  const operation = (kind: 'INCOME' | 'EXPENSE', amount: number, currency: string) =>
    ({ type: 'OPERATION', kind, amount, currency }) as WorkspaceFeedItem
  const items = [
    operation('EXPENSE', 0.1, 'EUR'),
    operation('INCOME', 2000, 'EUR'),
    operation('EXPENSE', 0.2, 'EUR'),
    operation('EXPENSE', 123, 'USD'),
    { type: 'TRANSFER' } as WorkspaceFeedItem,
  ]

  expect(spentOnScreen(items)).toEqual([
    { currency: 'EUR', amount: 0.3 },
    { currency: 'USD', amount: 123 },
  ])
})
