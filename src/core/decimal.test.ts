import { describe, expect, test } from 'vitest'
import {
  amountPattern,
  balanceWithoutAnchor,
  impliedRate,
  isTypingAmount,
  toDecimal,
  withLeadingZero,
} from './decimal'

describe('toDecimal', () => {
  test('reads a point or a comma, and nothing typed as no value', () => {
    expect(toDecimal('12.5')).toBe(12.5)
    expect(toDecimal(' 12,5 ')).toBe(12.5)
    expect(toDecimal('')).toBeNull()
    expect(toDecimal('   ')).toBeNull()
  })
})

describe('impliedRate', () => {
  test('is the received amount per unit sent, once both are typed', () => {
    expect(impliedRate('100', '117,5')).toBe(1.175)
    expect(impliedRate('100', '')).toBeNull()
    expect(impliedRate('0', '50')).toBeNull()
  })
})

describe('balanceWithoutAnchor', () => {
  test('moves by exactly the difference, with no floating-point residue', () => {
    expect(balanceWithoutAnchor(1500.1, 20.05)).toBe(1480.05)
    expect(balanceWithoutAnchor(0.3, 0.1)).toBe(0.2)
    expect(balanceWithoutAnchor(-10, -2.5)).toBe(-7.5)
  })
})

describe('isTypingAmount', () => {
  test('accepts a magnitude part-way through typing, up to four decimals', () => {
    for (const typed of ['', '12', '12.', '12,', '.44', '12.3456']) {
      expect(isTypingAmount(typed), typed).toBe(true)
    }
  })

  test('refuses a fifth decimal, a sign, a second point or letters', () => {
    for (const typed of ['12.34567', '-12', '1.2.3', '1,2,3', '12a']) {
      expect(isTypingAmount(typed), typed).toBe(false)
    }
  })
})

describe('amountPattern', () => {
  const finished = new RegExp(`^${amountPattern}$`)

  test('accepts a finished amount and refuses a point left dangling', () => {
    for (const typed of ['12', '12.5', '0,44', '.44']) {
      expect(finished.test(typed), typed).toBe(true)
    }
    for (const typed of ['12.', '12,', '12.34567']) {
      expect(finished.test(typed), typed).toBe(false)
    }
  })
})

describe('withLeadingZero', () => {
  test('writes out a leading point or comma, and leaves the rest alone', () => {
    expect(withLeadingZero('.44')).toBe('0.44')
    expect(withLeadingZero(',44')).toBe('0,44')
    expect(withLeadingZero('12.5')).toBe('12.5')
  })
})
