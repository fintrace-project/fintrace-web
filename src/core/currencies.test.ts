import { expect, test } from 'vitest'
import type { ConvertedAmount } from '@/core/api'
import { convertedRow } from '@/core/currencies'

const converted = (...rows: [currency: string, total: number, share: number | null][]): ConvertedAmount => ({
  currency: 'EUR',
  total: rows.reduce((sum, [, total]) => sum + total, 0),
  coveredCurrencies: rows.map(([currency]) => currency),
  ratesAsOf: '2026-12-01',
  byCurrency: rows.map(([currency, total, share]) => ({ currency, rate: 1, total, share })),
})

test('a row keeps its share while every balance is on one side of zero', () => {
  expect(convertedRow(converted(['EUR', 75, 0.75], ['USD', 25, 0.25]), 'EUR')?.share).toBe(0.75)
  expect(convertedRow(converted(['EUR', -75, 0.75], ['USD', -25, 0.25]), 'EUR')?.share).toBe(0.75)
  // A zero is on neither side
  expect(convertedRow(converted(['EUR', -75, 1], ['USD', 0, 0]), 'EUR')?.share).toBe(1)
})

test('with debts beside savings no row has a share, its converted amount kept', () => {
  const mixed = converted(['EUR', -60, 1.5], ['USD', 20, -0.5])
  expect(convertedRow(mixed, 'EUR')).toMatchObject({ total: -60, share: null })
  expect(convertedRow(mixed, 'USD')).toMatchObject({ total: 20, share: null })
})

test('a currency Core could not convert has no row', () => {
  expect(convertedRow(converted(['EUR', 75, 1]), 'USD')).toBeUndefined()
  expect(convertedRow(undefined, 'EUR')).toBeUndefined()
})
