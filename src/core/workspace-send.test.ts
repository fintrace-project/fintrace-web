import { describe, expect, test } from 'vitest'
import type { Account, Category, Workspace } from './api'
import { newDraft, type Draft, type DraftCategory } from './workspace-draft'
import { sendDraft, totalOf, type SendPort } from './workspace-send'

type Call =
  | { kind: 'workspace'; body: { workspaceName: string; defaultCurrency: string } }
  | { kind: 'roots' }
  | { kind: 'category'; body: { name: string; parentId: string; icon: string | null } }
  | {
      kind: 'account'
      body: { name: string; icon: string | null; currency: string; initialBalance: number | null }
    }

const SYSTEM: Partial<Category>[] = [
  { id: 'root-EXPENSE', systemCode: 'EXPENSE_ROOT' },
  { id: 'others-EXPENSE', systemCode: 'EXPENSE_OTHERS' },
  { id: 'root-INCOME', systemCode: 'INCOME_ROOT' },
  { id: 'others-INCOME', systemCode: 'INCOME_OTHERS' },
]

// Records every call in order; ids are derived from names, and any name in `failing` is refused once
function fakePort(failing: string[] = []) {
  const calls: Call[] = []
  const refuse = new Set(failing)
  const once = (name: string) => {
    if (refuse.delete(name)) {
      throw new Error(`refused ${name}`)
    }
  }
  const port: SendPort = {
    createWorkspace: async (body) => {
      calls.push({ kind: 'workspace', body })
      once(body.workspaceName)
      return { id: 'ws' } as Workspace
    },
    listCategories: async (workspaceId) => {
      expect(workspaceId).toBe('ws')
      calls.push({ kind: 'roots' })
      return SYSTEM as Category[]
    },
    createCategory: async (workspaceId, body) => {
      expect(workspaceId).toBe('ws')
      calls.push({ kind: 'category', body })
      await Promise.resolve()
      once(body.name)
      return { id: `id-${body.name}` } as Category
    },
    createAccount: async (workspaceId, body) => {
      expect(workspaceId).toBe('ws')
      calls.push({ kind: 'account', body })
      once(body.name)
      return { id: `id-${body.name}` } as Account
    },
  }
  return { port, calls }
}

const draftWithAccounts = (): Draft => ({
  ...newDraft('EUR'),
  name: 'Personal',
  accounts: [
    {
      key: 'card',
      name: 'Card',
      icon: 'icon.finance.card',
      currency: 'EUR',
      initialBalance: '1,5',
      followsCurrency: false,
    },
    { key: 'cash', name: 'Cash', icon: null, currency: 'USD', initialBalance: '', followsCurrency: false },
    { key: 'loan', name: 'Loan', icon: null, currency: 'EUR', initialBalance: '-20', followsCurrency: false },
  ],
})

// Counted from the draft, so a change to the default tree leaves these tests alone
const countOf = (tree: DraftCategory[]): number =>
  tree.reduce((count, category) => count + 1 + countOf(category.children), 0)
const categoriesIn = (draft: Draft) => countOf([...draft.expense, ...draft.income])
const childNames = (category: DraftCategory) => category.children.map((child) => child.name)

const categoryCalls = (calls: Call[]) =>
  calls.flatMap((call) => (call.kind === 'category' ? [call.body] : []))
const categoryNamed = (calls: Call[], name: string) => categoryCalls(calls).find((body) => body.name === name)
const indexOf = (calls: Call[], predicate: (call: Call) => boolean) => calls.findIndex(predicate)
const lastIndexOf = (calls: Call[], predicate: (call: Call) => boolean) => calls.findLastIndex(predicate)

describe('sendDraft', () => {
  test('sends the workspace, the top level under its roots, the children under their parents, then the accounts', async () => {
    const { port, calls } = fakePort()
    const draft = draftWithAccounts()
    const outcome = await sendDraft(draft, port)

    expect(outcome).toEqual({ ok: true, workspaceId: 'ws' })
    expect(calls[0]).toEqual({
      kind: 'workspace',
      body: { workspaceName: 'Personal', defaultCurrency: 'EUR' },
    })
    expect(categoryNamed(calls, 'Food')?.parentId).toBe('root-EXPENSE')
    expect(categoryNamed(calls, 'Salary')?.parentId).toBe('root-INCOME')
    expect(categoryNamed(calls, 'Groceries')?.parentId).toBe('id-Food')
    expect(categoryNamed(calls, 'Taxi')?.parentId).toBe('id-Transport')
    expect(categoryCalls(calls)).toHaveLength(categoriesIn(draft))

    const isChild = (call: Call) => call.kind === 'category' && !call.body.parentId.startsWith('root-')
    const isTopLevel = (call: Call) => call.kind === 'category' && call.body.parentId.startsWith('root-')
    expect(lastIndexOf(calls, isTopLevel)).toBeLessThan(indexOf(calls, isChild))
    expect(lastIndexOf(calls, (call) => call.kind === 'category')).toBeLessThan(
      indexOf(calls, (call) => call.kind === 'account'),
    )
  })

  test('sends a default category with its icon and an added one with null', async () => {
    const draft = draftWithAccounts()
    draft.expense.push({ key: 'lottery', name: 'Lottery', icon: null, children: [] })
    const { port, calls } = fakePort()
    await sendDraft(draft, port)

    expect(categoryNamed(calls, 'Groceries')?.icon).toBe('icon.food.groceries')
    expect(categoryNamed(calls, 'Lottery')).toEqual({ name: 'Lottery', parentId: 'root-EXPENSE', icon: null })
  })

  test('sends the icon chosen for an added category', async () => {
    const draft = draftWithAccounts()
    draft.expense.push({ key: 'lottery', name: 'Lottery', icon: 'icon.entertainment.games', children: [] })
    const { port, calls } = fakePort()
    await sendDraft(draft, port)

    expect(categoryNamed(calls, 'Lottery')?.icon).toBe('icon.entertainment.games')
  })

  test('sends accounts with their icon and their balance as a number', async () => {
    const { port, calls } = fakePort()
    await sendDraft(draftWithAccounts(), port)

    expect(calls.flatMap((call) => (call.kind === 'account' ? [call.body] : []))).toEqual([
      { name: 'Card', icon: 'icon.finance.card', currency: 'EUR', initialBalance: 1.5 },
      { name: 'Cash', icon: null, currency: 'USD', initialBalance: null },
      { name: 'Loan', icon: null, currency: 'EUR', initialBalance: -20 },
    ])
  })

  test('sends the seeded accounts with a recorded zero', async () => {
    const { port, calls } = fakePort()
    await sendDraft({ ...newDraft('EUR'), name: 'Personal' }, port)

    expect(calls.flatMap((call) => (call.kind === 'account' ? [call.body] : []))).toEqual([
      { name: 'Current', icon: 'icon.finance.card', currency: 'EUR', initialBalance: 0 },
      { name: 'Savings', icon: 'icon.finance.safe', currency: 'EUR', initialBalance: 0 },
      { name: 'Cash', icon: 'icon.finance.cash', currency: 'EUR', initialBalance: 0 },
    ])
  })

  test('a skipped step sends nothing', async () => {
    const expenseSkipped = {
      ...draftWithAccounts(),
      skipped: { expense: true, income: false, accounts: false },
    }
    const first = fakePort()
    await sendDraft(expenseSkipped, first.port)
    expect(categoryCalls(first.calls).map((body) => body.name)).toEqual(
      expenseSkipped.income.map((category) => category.name),
    )
    expect(categoryCalls(first.calls).every((body) => body.parentId === 'root-INCOME')).toBe(true)
    expect(totalOf(expenseSkipped)).toBe(1 + countOf(expenseSkipped.income) + 3)

    const categoriesSkipped = {
      ...draftWithAccounts(),
      skipped: { expense: true, income: true, accounts: false },
    }
    const second = fakePort()
    await sendDraft(categoriesSkipped, second.port)
    expect(second.calls.map((call) => call.kind)).toEqual(['workspace', 'account', 'account', 'account'])
    expect(totalOf(categoriesSkipped)).toBe(4)

    const allSkipped = { ...draftWithAccounts(), skipped: { expense: true, income: true, accounts: true } }
    const third = fakePort()
    expect(await sendDraft(allSkipped, third.port)).toEqual({ ok: true, workspaceId: 'ws' })
    expect(third.calls.map((call) => call.kind)).toEqual(['workspace'])
    expect(totalOf(allSkipped)).toBe(1)
  })

  test('an empty tree lists no roots', async () => {
    const draft = { ...draftWithAccounts(), expense: [], income: [] }
    const { port, calls } = fakePort()
    await sendDraft(draft, port)
    expect(calls.some((call) => call.kind === 'roots')).toBe(false)
  })

  test('a failed workspace sends nothing else', async () => {
    const { port, calls } = fakePort(['Personal'])
    const outcome = await sendDraft(draftWithAccounts(), port)

    expect(outcome).toMatchObject({ ok: false, state: { workspaceId: null, created: {} } })
    expect(outcome.ok || outcome.error.message).toBe('refused Personal')
    expect(calls).toHaveLength(1)
  })

  test('a failed child stops before the accounts; a retry sends only what is left', async () => {
    const draft = draftWithAccounts()
    const { port, calls } = fakePort(['Fuel'])
    const outcome = await sendDraft(draft, port)

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.unsent).toEqual(['Fuel', 'Card', 'Cash', 'Loan'])
    expect(outcome.error.message).toBe('refused Fuel')
    expect(outcome.state.workspaceId).toBe('ws')
    const groceries = draft.expense[0]!.children[0]!
    expect(outcome.state.created[groceries.key]).toBe('id-Groceries')
    expect(calls.some((call) => call.kind === 'account')).toBe(false)

    calls.length = 0
    const retried = await sendDraft(draft, port, outcome.state)
    expect(retried).toEqual({ ok: true, workspaceId: 'ws' })
    expect(calls).toEqual([
      { kind: 'roots' },
      { kind: 'category', body: { name: 'Fuel', parentId: 'id-Transport', icon: 'icon.transport.fuel' } },
      {
        kind: 'account',
        body: { name: 'Card', icon: 'icon.finance.card', currency: 'EUR', initialBalance: 1.5 },
      },
      { kind: 'account', body: { name: 'Cash', icon: null, currency: 'USD', initialBalance: null } },
      { kind: 'account', body: { name: 'Loan', icon: null, currency: 'EUR', initialBalance: -20 } },
    ])
  })

  test('a failed parent keeps its children unsent', async () => {
    const draft = draftWithAccounts()
    const { port, calls } = fakePort(['Home'])
    const outcome = await sendDraft(draft, port)

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    // The top level failed, so no child went out, not only Home's
    expect(outcome.unsent).toEqual([
      ...draft.expense.flatMap((top) =>
        top.name === 'Home' ? [top.name, ...childNames(top)] : childNames(top),
      ),
      ...draft.income.flatMap(childNames),
      'Card',
      'Cash',
      'Loan',
    ])
    expect(categoryCalls(calls).every((body) => body.parentId.startsWith('root-'))).toBe(true)

    calls.length = 0
    expect(await sendDraft(draft, port, outcome.state)).toEqual({ ok: true, workspaceId: 'ws' })
    const resent = categoryCalls(calls).map((body) => [body.name, body.parentId])
    expect(resent[0]).toEqual(['Home', 'root-EXPENSE'])
    expect(resent).toContainEqual(['Rent', 'id-Home'])
    expect(resent).toContainEqual(['Groceries', 'id-Food'])
    // Home, then every child
    expect(resent).toHaveLength(1 + categoriesIn(draft) - draft.expense.length - draft.income.length)
  })

  test('a failed account leaves only the unsent accounts', async () => {
    const draft = draftWithAccounts()
    const { port } = fakePort(['Cash'])
    const outcome = await sendDraft(draft, port)

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.unsent).toEqual(['Cash'])
  })

  test('reports progress up to totalOf', async () => {
    const draft = draftWithAccounts()
    const reported: number[] = []
    await sendDraft(draft, fakePort().port, undefined, (sent) => reported.push(sent))

    expect(totalOf(draft)).toBe(1 + categoriesIn(draft) + 3)
    expect(reported.at(-1)).toBe(totalOf(draft))
    expect(reported).toEqual([...reported].sort((a, b) => a - b))
  })
})
