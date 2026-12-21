import { describe, expect, test } from 'vitest'
import type {
  Account,
  Category,
  CategoryTreeCreated,
  CategoryTreeNode,
  CategoryTreeTopNode,
  Workspace,
} from './api'
import { newDraft, type Draft, type DraftCategory } from './workspace-draft'
import { sendDraft, totalOf, type SendPort } from './workspace-send'

type Call =
  | { kind: 'workspace'; body: { workspaceName: string; defaultCurrency: string } }
  | { kind: 'roots' }
  | { kind: 'tree'; nodes: CategoryTreeTopNode[] }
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

const namesIn = (nodes: CategoryTreeNode[]): string[] =>
  nodes.flatMap((node) => [node.name, ...namesIn(node.children ?? [])])

const answer = (nodes: CategoryTreeNode[]): CategoryTreeCreated[] =>
  nodes.map((node) => ({
    category: { id: `id-${node.name}` } as Category,
    children: answer(node.children ?? []),
  }))

function fakePort(failing: string[] = []) {
  const calls: Call[] = []
  const refuse = new Set(failing)
  const once = (names: string[]) => {
    const refused = names.find((name) => refuse.delete(name))
    if (refused !== undefined) {
      throw new Error(`refused ${refused}`)
    }
  }
  const port: SendPort = {
    createWorkspace: async (body) => {
      calls.push({ kind: 'workspace', body })
      once([body.workspaceName])
      return { id: 'ws' } as Workspace
    },
    listCategories: async (workspaceId) => {
      expect(workspaceId).toBe('ws')
      calls.push({ kind: 'roots' })
      return SYSTEM as Category[]
    },
    createTree: async (workspaceId, nodes) => {
      expect(workspaceId).toBe('ws')
      calls.push({ kind: 'tree', nodes })
      once(namesIn(nodes))
      return answer(nodes)
    },
    createAccount: async (workspaceId, body) => {
      expect(workspaceId).toBe('ws')
      calls.push({ kind: 'account', body })
      once([body.name])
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
const allNames = (tree: DraftCategory[]): string[] =>
  tree.flatMap((category) => [category.name, ...allNames(category.children)])

const treeCalls = (calls: Call[]) => calls.flatMap((call) => (call.kind === 'tree' ? [call.nodes] : []))
const nodeNamed = (nodes: CategoryTreeNode[], name: string): CategoryTreeNode | undefined =>
  nodes.find((node) => node.name === name) ??
  nodes.map((node) => nodeNamed(node.children ?? [], name)).find((found) => found !== undefined)
const topNamed = (calls: Call[], name: string) =>
  treeCalls(calls)
    .flat()
    .find((node) => node.name === name)

describe('sendDraft', () => {
  test('sends the workspace, the whole tree under its roots in one request, then the accounts', async () => {
    const { port, calls } = fakePort()
    const draft = draftWithAccounts()
    const outcome = await sendDraft(draft, port)

    expect(outcome).toEqual({ ok: true, workspaceId: 'ws' })
    expect(calls.map((call) => call.kind)).toEqual([
      'workspace',
      'roots',
      'tree',
      'account',
      'account',
      'account',
    ])
    expect(calls[0]).toEqual({
      kind: 'workspace',
      body: { workspaceName: 'Personal', defaultCurrency: 'EUR' },
    })
    const nodes = treeCalls(calls)[0]!
    expect(nodes.map((node) => node.name)).toEqual([...draft.expense, ...draft.income].map((top) => top.name))
    expect(topNamed(calls, 'Food')?.parentId).toBe('root-EXPENSE')
    expect(topNamed(calls, 'Salary')?.parentId).toBe('root-INCOME')
    expect(nodeNamed(nodes, 'Food')?.children?.map((child) => child.name)).toContain('Groceries')
    expect(namesIn(nodes)).toHaveLength(categoriesIn(draft))
  })

  test('sends a default category with its icon and an added one with null', async () => {
    const draft = draftWithAccounts()
    draft.expense.push({ key: 'lottery', name: 'Lottery', icon: null, children: [] })
    const { port, calls } = fakePort()
    await sendDraft(draft, port)

    const nodes = treeCalls(calls)[0]!
    expect(nodeNamed(nodes, 'Groceries')?.icon).toBe('icon.food.groceries')
    expect(topNamed(calls, 'Lottery')).toEqual({
      name: 'Lottery',
      parentId: 'root-EXPENSE',
      icon: null,
      children: [],
    })
  })

  test('sends the icon chosen for an added category', async () => {
    const draft = draftWithAccounts()
    draft.expense.push({ key: 'lottery', name: 'Lottery', icon: 'icon.entertainment.games', children: [] })
    const { port, calls } = fakePort()
    await sendDraft(draft, port)

    expect(topNamed(calls, 'Lottery')?.icon).toBe('icon.entertainment.games')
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
    const nodes = treeCalls(first.calls)[0]!
    expect(namesIn(nodes)).toEqual(allNames(expenseSkipped.income))
    expect(nodes.every((node) => node.parentId === 'root-INCOME')).toBe(true)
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

  test('an empty tree lists no roots and sends no tree', async () => {
    const draft = { ...draftWithAccounts(), expense: [], income: [] }
    const { port, calls } = fakePort()
    await sendDraft(draft, port)
    expect(calls.map((call) => call.kind)).toEqual(['workspace', 'account', 'account', 'account'])
  })

  test('a failed workspace sends nothing else', async () => {
    const { port, calls } = fakePort(['Personal'])
    const outcome = await sendDraft(draftWithAccounts(), port)

    expect(outcome).toMatchObject({ ok: false, state: { workspaceId: null, created: {} } })
    expect(outcome.ok || outcome.error.message).toBe('refused Personal')
    expect(calls).toHaveLength(1)
  })

  test('a refused tree leaves every category unsent and stops before the accounts; a retry sends it whole', async () => {
    const draft = draftWithAccounts()
    const { port, calls } = fakePort(['Fuel'])
    const outcome = await sendDraft(draft, port)

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.error.message).toBe('refused Fuel')
    expect(outcome.unsent).toEqual([
      ...allNames(draft.expense),
      ...allNames(draft.income),
      'Card',
      'Cash',
      'Loan',
    ])
    expect(outcome.state).toEqual({ workspaceId: 'ws', created: {} })
    expect(calls.some((call) => call.kind === 'account')).toBe(false)

    calls.length = 0
    const retried = await sendDraft(draft, port, outcome.state)
    expect(retried).toEqual({ ok: true, workspaceId: 'ws' })
    expect(calls.map((call) => call.kind)).toEqual(['roots', 'tree', 'account', 'account', 'account'])
    expect(namesIn(treeCalls(calls)[0]!)).toHaveLength(categoriesIn(draft))
  })

  test("keeps each category's id from the tree's answer, so a retry after an account sends no category", async () => {
    const draft = draftWithAccounts()
    const { port, calls } = fakePort(['Cash'])
    const outcome = await sendDraft(draft, port)

    expect(outcome.ok).toBe(false)
    if (outcome.ok) return
    expect(outcome.unsent).toEqual(['Cash'])
    const food = draft.expense.find((top) => top.name === 'Food')!
    expect(outcome.state.created[food.key]).toBe('id-Food')
    expect(outcome.state.created[food.children[0]!.key]).toBe(`id-${food.children[0]!.name}`)
    expect(Object.keys(outcome.state.created)).toHaveLength(categoriesIn(draft) + 2)

    calls.length = 0
    expect(await sendDraft(draft, port, outcome.state)).toEqual({ ok: true, workspaceId: 'ws' })
    expect(calls).toEqual([
      { kind: 'account', body: { name: 'Cash', icon: null, currency: 'USD', initialBalance: null } },
    ])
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
