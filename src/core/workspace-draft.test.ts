import { describe, expect, test } from 'vitest'
import { childrenOf, lineage, othersOf, rootOf } from './categories'
import { nameProblem } from './names'
import {
  addCategory,
  defaultName,
  draftCategories,
  draftRootId,
  editAccount,
  newDraft,
  removeCategory,
  editCategory,
  withCurrency,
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

describe('defaultName', () => {
  test('a user with no workspace by that name gets the plain one', () => {
    expect(defaultName([])).toBe('My finances')
    expect(defaultName(['Personal'])).toBe('My finances')
  })

  test('a taken name is numbered from 2, skipping numbers also taken, whatever their case or spacing', () => {
    expect(defaultName(['My finances'])).toBe('My finances 2')
    expect(defaultName(['my finances ', 'MY FINANCES 2', 'My finances 4'])).toBe('My finances 3')
  })
})

describe('nameProblem', () => {
  test('a name Core accepts has no problem', () => {
    for (const name of [
      'Food',
      'Кафе',
      'Café',
      'Café',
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
      skipped: { expense: false, income: false, accounts: false },
    })
  })

  test('holds Current, Savings and Cash at zero in its currency, following it', () => {
    const draft = newDraft('EUR', counter())
    expect(
      draft.accounts.map((account) => [account.name, account.icon, account.initialBalance, account.currency]),
    ).toEqual([
      ['Current', 'icon.finance.card', '0', 'EUR'],
      ['Savings', 'icon.finance.safe', '0', 'EUR'],
      ['Cash', 'icon.finance.cash', '0', 'EUR'],
    ])
    expect(draft.accounts.every((account) => account.followsCurrency)).toBe(true)
    expect(new Set(draft.accounts.map((account) => account.key)).size).toBe(3)
  })

  test('two drafts share no category objects', () => {
    const first = newDraft('EUR')
    const second = newDraft('EUR')
    first.expense[0]!.children.push(leaf('extra', 'Extra'))
    expect(second.expense[0]!.children).toHaveLength(4)
  })
})

describe('accounts', () => {
  test('edit changes only the named account, which stops following the currency', () => {
    const accounts = newDraft('EUR', counter()).accounts
    const savings = accounts[1]!
    const edited = editAccount(accounts, savings.key, {
      name: 'Deposit',
      icon: 'icon.finance.account',
      currency: 'USD',
      initialBalance: '250',
    })
    expect(edited[1]).toEqual({
      key: savings.key,
      name: 'Deposit',
      icon: 'icon.finance.account',
      currency: 'USD',
      initialBalance: '250',
      followsCurrency: false,
    })
    expect(edited[0]).toBe(accounts[0])
    expect(accounts[1]).toBe(savings)
  })

  test('the currency moves only the accounts still following it', () => {
    const draft = newDraft('EUR', counter())
    const savings = draft.accounts[1]!
    const edited = { ...draft, accounts: editAccount(draft.accounts, savings.key, { ...savings }) }
    const moved = withCurrency(edited, 'RSD')
    expect(moved.currency).toBe('RSD')
    expect(moved.accounts.map((account) => [account.name, account.currency])).toEqual([
      ['Current', 'RSD'],
      ['Savings', 'EUR'],
      ['Cash', 'RSD'],
    ])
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
