import { describe, expect, test } from 'vitest'
import { chipOf, findIcons, ICON_CHIPS, ICON_NAMES, iconLabel } from './icon-catalog'

describe('ICON_NAMES', () => {
  test("holds Core's 128 names once each, in Core's order", () => {
    expect(ICON_NAMES).toHaveLength(128)
    expect(new Set(ICON_NAMES).size).toBe(128)
    expect(ICON_NAMES[0]).toBe('icon.general.income')
    expect(ICON_NAMES.at(-1)).toBe('icon.giving.flowers')
  })
})

describe('chipOf', () => {
  test("merges Core's groups into the chips", () => {
    expect(chipOf('icon.general.misc')).toBe('money')
    expect(chipOf('icon.finance.card')).toBe('money')
    expect(chipOf('icon.travel.hotel')).toBe('transport')
    expect(chipOf('icon.personal.beauty')).toBe('health')
    expect(chipOf('icon.online.streaming')).toBe('leisure')
    expect(chipOf('icon.entertainment.cinema')).toBe('leisure')
    expect(chipOf('icon.giving.charity')).toBe('people')
    expect(chipOf('icon.family.kids')).toBe('people')
  })

  test('puts every name under a chip offered', () => {
    for (const name of ICON_NAMES) {
      expect(ICON_CHIPS, name).toContain(chipOf(name))
    }
  })
})

describe('iconLabel', () => {
  test('reads the label, or falls back to the name', () => {
    expect(iconLabel('icon.transport.public-transport')).toBe('Public transport')
    expect(iconLabel('icon.no.such')).toBe('icon.no.such')
  })
})

describe('findIcons', () => {
  test('lists every name under All with no query, and a chip its own', () => {
    expect(findIcons('', 'all')).toEqual(ICON_NAMES)
    const food = findIcons('', 'food')
    expect(food.length).toBeGreaterThan(0)
    expect(food.every((name) => name.startsWith('icon.food.'))).toBe(true)
  })

  test("matches a label or a chip's name, case and spaces aside", () => {
    expect(findIcons(' TAXI ', 'all')).toContain('icon.transport.taxi')
    expect(findIcons('food', 'all')).toEqual(expect.arrayContaining(findIcons('', 'food')))
    expect(findIcons('taxi', 'food')).toEqual([])
  })

  test('finds nothing for a word no icon has', () => {
    expect(findIcons('zzz', 'all')).toEqual([])
  })
})
