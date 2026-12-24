import { describe, expect, test } from 'vitest'
import { nameMessage, nameProblem } from './names'

describe('nameProblem', () => {
  test('a name Core accepts has no problem', () => {
    for (const name of [
      'Food',
      'Кафе',
      'Café',
      'Public transport',
      'A&B (2)',
      'Cafe\u0301',
      'Dr. Smith',
      'A/C',
      '50% off',
      'Мои деньги',
      'Vacation \u{1F3D6}\uFE0F',
      '\u{1F1F7}\u{1F1F8}',
      'x'.repeat(60),
      // 60 code points, 61 UTF-16 units
      `${'x'.repeat(59)}\u{1F600}`,
    ]) {
      expect(nameProblem(name), name).toBeNull()
    }
  })

  test('a name Core refuses has a problem', () => {
    expect(nameProblem('')).toBe('required')
    expect(nameProblem('   ')).toBe('required')
    expect(nameProblem('x'.repeat(61))).toBe('tooLong')
    expect(nameProblem(`${'x'.repeat(60)}\u{1F600}`)).toBe('tooLong')
    for (const name of [
      'Dr.\u00A0Smith',
      ' Food',
      '\u0301Cafe',
      'Food\tDrinks',
      'abc\u202Edef',
      'ab\u200Ccd',
      '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}',
    ]) {
      expect(nameProblem(name), JSON.stringify(name)).toBe('characters')
    }
  })
})

describe('nameMessage', () => {
  test('says what is wrong, or nothing for a name Core accepts', () => {
    expect(nameMessage('Dr. Smith')).toBeNull()
    expect(nameMessage('')).toBe('Enter a name')
    expect(nameMessage('x'.repeat(61))).toBe('At most 60 characters')
    expect(nameMessage('Cash\u00A0box')).toBe(
      'Use visible characters; no tabs, special spaces or joined emoji',
    )
  })
})
