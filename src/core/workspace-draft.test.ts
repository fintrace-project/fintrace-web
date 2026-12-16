import { describe, expect, test } from 'vitest'
import { childrenOf, lineage, othersOf, rootOf } from './categories'
import {
  addCategory,
  draftCategories,
  draftRootId,
  nameProblem,
  newDraft,
  removeCategory,
  editCategory,
  type Draft,
  type DraftCategory,
} from './workspace-draft'

const counter = () => {
  let n = 0
  return () => `k${n++}`
}

const flatten = (tree: DraftCategory[]): DraftCategory[] =>
  tree.flatMap((category) => [category, ...flatten(category.children)])

const allKeys = (draft: Draft) => flatten([...draft.expense, ...draft.income]).map((category) => category.key)

const leaf = (key: string, name: string): DraftCategory => ({ key, name, icon: null, children: [] })

const sample = (): DraftCategory[] => [
  {
    key: 'food',
    name: 'Food',
    icon: 'icon.food.restaurant',
    children: [leaf('groceries', 'Groceries'), leaf('cafes', 'Cafes')],
  },
  leaf('health', 'Health'),
]

describe('nameProblem', () => {
  test('a name Core accepts has no problem', () => {
    for (const name of ['Food', 'Кафе', 'Café', 'Café', 'Public transport', 'A&B (2)', 'x'.repeat(30)]) {
      expect(nameProblem(name), name).toBeNull()
    }
  })

  test('a name Core refuses has a problem', () => {
    expect(nameProblem('')).toBe('required')
    expect(nameProblem('   ')).toBe('required')
    expect(nameProblem('x'.repeat(31))).toBe('tooLong')
    expect(nameProblem(' Food')).toBe('characters')
    expect(nameProblem('́Cafe')).toBe('characters')
    expect(nameProblem('Food/Drinks')).toBe('characters')
    expect(nameProblem('Food.')).toBe('characters')
  })
})

describe('newDraft', () => {
  test('holds the default tree with distinct keys', () => {
    const draft = newDraft('EUR', counter())
    expect(draft.expense.map((category) => category.name)).toEqual([
      'Food',
      'Home',
      'Transport',
      'Health',
      'Family',
      'Personal care',
      'Clothes',
      'Entertainment',
      'Subscriptions',
      'Travel',
      'Gifts',
      'Education',
      'Fees and taxes',
    ])
    const childrenOfNamed = (name: string) =>
      draft.expense.find((category) => category.name === name)!.children.map((category) => category.name)
    expect(draft.expense[0]!.children.map((category) => [category.name, category.icon])).toEqual([
      ['Groceries', 'icon.food.groceries'],
      ['Cafes', 'icon.food.cafe'],
      ['Restaurants', 'icon.food.restaurant'],
      ['Delivery', 'icon.food.delivery'],
    ])
    expect(draft.expense[2]!.children.map((category) => [category.name, category.icon])).toEqual([
      ['Fuel', 'icon.transport.fuel'],
      ['Public transport', 'icon.transport.public-transport'],
      ['Taxi', 'icon.transport.taxi'],
      ['Parking', 'icon.transport.parking'],
      ['Car service', 'icon.transport.car-service'],
    ])
    expect(childrenOfNamed('Fees and taxes')).toEqual(['Taxes', 'Insurance', 'Fees', 'Fines'])
    expect(childrenOfNamed('Travel')).toEqual([
      'Hotels',
      'Flights',
      'Excursions',
      'Attractions',
      'Museums',
      'Souvenirs',
      'Documents',
    ])
    expect(draft.income.map((category) => [category.name, category.icon])).toEqual([
      ['Salary', 'icon.work.salary'],
      ['Bonus', 'icon.work.bonus'],
      ['Freelance', 'icon.work.freelance'],
      ['Transfer', 'icon.finance.exchange'],
      ['Gifts', 'icon.giving.gift'],
      ['Interest', 'icon.finance.interest'],
      ['Cashback', 'icon.finance.cashback'],
      ['Investments', 'icon.finance.investment'],
      ['Rental income', 'icon.work.rental'],
    ])
    expect(new Set(allKeys(draft)).size).toBe(allKeys(draft).length)
    expect(draft).toMatchObject({
      name: '',
      currency: 'EUR',
      start: 'empty',
      accounts: [],
      skipped: { expense: false, income: false, accounts: false },
    })
  })

  test('two drafts share no category objects', () => {
    const first = newDraft('EUR')
    const second = newDraft('EUR')
    first.expense[0]!.children.push(leaf('extra', 'Extra'))
    expect(second.expense[0]!.children).toHaveLength(4)
  })
})

describe('tree operations', () => {
  test('add appends at the top level or under a parent', () => {
    expect(addCategory(sample(), null, leaf('new', 'Pets')).map((category) => category.name)).toEqual([
      'Food',
      'Health',
      'Pets',
    ])
    const added = addCategory(sample(), 'food', leaf('new', 'Bakery'))
    expect(added[0]!.children.map((category) => category.name)).toEqual(['Groceries', 'Cafes', 'Bakery'])
  })

  test('edit changes only the named category', () => {
    const edited = editCategory(sample(), 'cafes', { name: 'Coffee', icon: 'icon.food.bakery' })
    expect(edited[0]!.name).toBe('Food')
    expect(edited[0]!.children.map((category) => category.name)).toEqual(['Groceries', 'Coffee'])
    expect(edited[0]!.children[1]!.icon).toBe('icon.food.bakery')
    expect(edited[1]!.name).toBe('Health')
  })

  test('edit clears an icon', () => {
    const edited = editCategory(sample(), 'food', { name: 'Food', icon: null })
    expect(edited[0]!.icon).toBeNull()
    expect(edited[0]!.children).toHaveLength(2)
  })

  test('removing a parent removes its children', () => {
    const removed = removeCategory(sample(), 'food')
    expect(flatten(removed).map((category) => category.name)).toEqual(['Health'])
    expect(flatten(removeCategory(sample(), 'groceries')).map((category) => category.name)).toEqual([
      'Food',
      'Cafes',
      'Health',
    ])
  })

  test('the operations leave the given tree untouched', () => {
    const tree = sample()
    const before = structuredClone(tree)
    addCategory(tree, 'food', leaf('new', 'Bakery'))
    editCategory(tree, 'cafes', { name: 'Coffee', icon: null })
    removeCategory(tree, 'groceries')
    expect(tree).toEqual(before)
  })
})

describe('draftCategories', () => {
  test('puts the top level under a stand-in root, without the Others Core seeds', () => {
    const categories = draftCategories(sample(), 'EXPENSE')
    const root = rootOf(categories, 'EXPENSE')!
    expect(root.id).toBe(draftRootId('EXPENSE'))
    expect(othersOf(categories, 'EXPENSE')).toBeUndefined()
    expect(childrenOf(categories, root.id).map((category) => category.name)).toEqual(['Food', 'Health'])
  })

  test('keeps each key as its id, under its parent, with its icon and the branch as its kind', () => {
    const categories = draftCategories(sample(), 'INCOME')
    expect(categories.every((category) => category.kind === 'INCOME' && !category.archived)).toBe(true)
    expect(categories.find((category) => category.id === 'food')).toMatchObject({
      icon: 'icon.food.restaurant',
      systemCode: null,
    })
    expect(lineage(categories, 'cafes').map((category) => category.id)).toEqual(['food', 'cafes'])
  })
})
