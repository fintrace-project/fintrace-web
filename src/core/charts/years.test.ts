import { expect, test } from 'vitest'
import type { BalanceSeries } from '@/core/api'
import { yearBarsOf, yearsHeadline } from './years'

const amounts = (total: number, change?: number) => ({ byCurrency: [{ currency: 'EUR', total, change }] })

const series = {
  from: '2025-03-10',
  opening: amounts(100),
  buckets: [
    { start: '2025-01-01', balance: amounts(150, 50) },
    { start: '2026-01-01', balance: amounts(120, -30) },
  ],
  totals: amounts(120, 20),
} as unknown as BalanceSeries

const figure = { all: false, currency: 'EUR' }
const bars = yearBarsOf(series, figure, '2026-06-01')

test('a year picked puts its own change beside the balance today', () => {
  expect(yearsHeadline(series, figure, bars, bars[0])).toEqual({
    total: 120,
    change: 50,
    year: '2025',
    picked: true,
  })
})

test('with no year picked the change is the whole history', () => {
  expect(yearsHeadline(series, figure, bars, undefined)).toEqual({
    total: 120,
    change: 20,
    year: '2025',
    picked: false,
  })
})

test('a currency with no balance has no headline', () => {
  const dollars = { all: false, currency: 'USD' }
  expect(yearsHeadline(series, dollars, yearBarsOf(series, dollars, '2026-06-01'), undefined)).toBeUndefined()
})
