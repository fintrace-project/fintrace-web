import { expect, test } from 'vitest'
import type { CurrencyAmounts } from '@/core/api'
import { changeOf } from '@/core/balance-change'

const amounts: CurrencyAmounts = {
  byCurrency: [
    { currency: 'EUR', total: 77, change: -23, changeRatio: -0.23 },
    { currency: 'USD', total: 50, change: 50, changeRatio: null },
    { currency: 'GBP', total: 5 },
  ],
  converted: {
    currency: 'EUR',
    total: 120,
    coveredCurrencies: ['EUR', 'USD'],
    ratesAsOf: '2026-12-01',
    byCurrency: [],
    change: 20,
    changeRatio: 0.2,
  },
}

test("a currency's own change is told from the converted one", () => {
  expect(changeOf(amounts, 'EUR', false)).toEqual({ amount: -23, ratio: -0.23 })
  expect(changeOf(amounts, 'EUR', true)).toEqual({ amount: 20, ratio: 0.2 })
})

test('a balance that started at zero has a change and no ratio', () => {
  expect(changeOf(amounts, 'USD', false)).toEqual({ amount: 50, ratio: undefined })
})

test('a figure that did not move, or Core gives no change for, has none', () => {
  expect(changeOf(amounts, 'GBP', false)).toBeNull()
  expect(changeOf(amounts, 'RSD', false)).toBeNull()
  const still = { currency: 'EUR', total: 77, change: 0, changeRatio: 0 }
  expect(changeOf({ ...amounts, byCurrency: [still] }, 'EUR', false)).toBeNull()
  expect(changeOf({ ...amounts, converted: null }, 'EUR', true)).toBeNull()
})
