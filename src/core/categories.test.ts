import { describe, expect, test } from 'vitest'
import type { Category } from './api'
import { childrenOf, listedOrder, siblingNamed, withSystemNames } from './categories'

const category = (id: string, name: string, systemCode: Category['systemCode'] = null): Category => ({
  id,
  workspaceId: 'w',
  parentId: systemCode === 'EXPENSE_ROOT' ? null : 'root',
  name,
  kind: 'EXPENSE',
  archived: false,
  systemCode,
  icon: null,
  recordedAt: '2026-12-16T10:00:00',
})

describe('withSystemNames', () => {
  test("names the seeded categories by their code, whatever Core stores, and leaves the user's alone", () => {
    const named = withSystemNames([
      category('root', 'stored root', 'EXPENSE_ROOT'),
      category('others', 'stored others', 'EXPENSE_OTHERS'),
      category('food', 'Еда'),
    ])
    expect(named.map((each) => each.name)).toEqual(['Expense', 'Others', 'Еда'])
  })
})

describe('childrenOf', () => {
  const categories = [
    category('root', 'Expense', 'EXPENSE_ROOT'),
    category('others', 'Others', 'EXPENSE_OTHERS'),
    category('travel', 'Travel'),
    category('food', 'Food'),
  ]

  test('reads siblings by name, Others last', () => {
    expect(childrenOf(categories, 'root').map((each) => each.name)).toEqual(['Food', 'Travel', 'Others'])
  })

  test('keeps the order the list holds them in, given listedOrder', () => {
    expect(childrenOf(categories, 'root', listedOrder(categories)).map((each) => each.name)).toEqual([
      'Others',
      'Travel',
      'Food',
    ])
  })
})

describe('siblingNamed', () => {
  const categories = [
    category('root', 'Expense', 'EXPENSE_ROOT'),
    category('food', 'Food'),
    { ...category('cafes', 'Cafes'), parentId: 'food' },
    { ...category('old', 'Bars', null), parentId: 'food', archived: true },
  ]

  test('finds a sibling of the same name, case and surrounding spaces aside', () => {
    expect(siblingNamed(categories, 'food', ' cafes ')).toBe(true)
    expect(siblingNamed(categories, 'root', 'Cafes')).toBe(false)
  })

  test('does not count the category being renamed, nor an archived sibling', () => {
    expect(siblingNamed(categories, 'food', 'Cafes', 'cafes')).toBe(false)
    expect(siblingNamed(categories, 'food', 'Bars')).toBe(false)
  })
})
