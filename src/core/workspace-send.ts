import { api, dataOf, type Account, type Category, type Workspace } from './api'
import { toDecimal } from './decimal'
import type { Draft, DraftAccount, DraftCategory } from './workspace-draft'

// Temporary until Core's tree endpoint (4.32): the tree goes with the single create request, the top level
// first and the children after, since a child needs its parent's id

export interface SendPort {
  createWorkspace(body: { workspaceName: string; defaultCurrency: string }): Promise<Workspace>
  listCategories(workspaceId: string): Promise<Category[]>
  createCategory(
    workspaceId: string,
    body: { name: string; parentId: string; icon: string | null },
  ): Promise<Category>
  createAccount(
    workspaceId: string,
    body: { name: string; icon: string | null; currency: string; initialBalance: number | null },
  ): Promise<Account>
}

export const apiPort: SendPort = {
  createWorkspace: async (body) => dataOf(await api.POST('/api/v1/workspaces', { body })),
  listCategories: async (workspaceId) =>
    dataOf(
      await api.GET('/api/v1/workspaces/{workspaceId}/categories', {
        params: { path: { workspaceId }, query: { includeArchived: false } },
      }),
    ).items,
  createCategory: async (workspaceId, body) =>
    dataOf(
      await api.POST('/api/v1/workspaces/{workspaceId}/categories', {
        params: { path: { workspaceId } },
        body,
      }),
    ),
  createAccount: async (workspaceId, body) =>
    dataOf(
      await api.POST('/api/v1/workspaces/{workspaceId}/accounts', {
        params: { path: { workspaceId } },
        body,
      }),
    ),
}

// What has been created so far, kept so a retry sends only the rest; `created` maps a draft key to Core's id
export interface SendState {
  workspaceId: string | null
  created: Record<string, string>
}

export type SendOutcome =
  { ok: true; workspaceId: string } | { ok: false; state: SendState; error: Error; unsent: string[] }

interface Placed {
  category: DraftCategory
  root: 'EXPENSE_ROOT' | 'INCOME_ROOT'
  parentKey: string | null
}

const placed = (draft: Draft): Placed[] => {
  const walk = (tree: DraftCategory[], root: Placed['root'], parentKey: string | null): Placed[] =>
    tree.flatMap((category) => [
      { category, root, parentKey },
      ...walk(category.children, root, category.key),
    ])
  return [
    ...(draft.skipped.expense ? [] : walk(draft.expense, 'EXPENSE_ROOT', null)),
    ...(draft.skipped.income ? [] : walk(draft.income, 'INCOME_ROOT', null)),
  ]
}

const accountsOf = (draft: Draft): DraftAccount[] => (draft.skipped.accounts ? [] : draft.accounts)

export const totalOf = (draft: Draft): number => 1 + placed(draft).length + accountsOf(draft).length

const asError = (reason: unknown) => (reason instanceof Error ? reason : new Error(String(reason)))

export async function sendDraft(
  draft: Draft,
  port: SendPort,
  state: SendState = { workspaceId: null, created: {} },
  onSent?: (sent: number) => void,
): Promise<SendOutcome> {
  const created = { ...state.created }
  let workspaceId = state.workspaceId
  const categories = placed(draft)
  const accounts = accountsOf(draft)
  const count = () => (workspaceId ? 1 : 0) + Object.keys(created).length

  const failed = (error: unknown): SendOutcome => ({
    ok: false,
    state: { workspaceId, created },
    error: asError(error),
    unsent: [
      ...categories.filter(({ category }) => !(category.key in created)).map(({ category }) => category.name),
      ...accounts.filter((account) => !(account.key in created)).map((account) => account.name),
    ],
  })

  // One stage's requests go out together; every success is kept before the first failure stops the send
  const stage = async <T extends { key: string }>(
    items: T[],
    create: (item: T) => Promise<{ id: string }>,
  ) => {
    const results = await Promise.allSettled(
      items.map(async (item) => {
        const { id } = await create(item)
        created[item.key] = id
        onSent?.(count())
      }),
    )
    return results.find((result) => result.status === 'rejected')?.reason as unknown
  }

  if (!workspaceId) {
    try {
      workspaceId = (
        await port.createWorkspace({ workspaceName: draft.name, defaultCurrency: draft.currency })
      ).id
      onSent?.(count())
    } catch (error) {
      return failed(error)
    }
  }
  const id = workspaceId

  const pending = categories.filter(({ category }) => !(category.key in created))
  if (pending.length > 0) {
    let roots: Category[]
    try {
      roots = await port.listCategories(id)
    } catch (error) {
      return failed(error)
    }
    const rootId = (code: Placed['root']) => roots.find((category) => category.systemCode === code)!.id
    const send = ({ category, root, parentKey }: Placed) =>
      port.createCategory(id, {
        name: category.name,
        parentId: parentKey === null ? rootId(root) : created[parentKey]!,
        icon: category.icon,
      })

    const topLevel = pending.filter(({ parentKey }) => parentKey === null)
    const topFailure = await stage(
      topLevel.map((each) => ({ ...each, key: each.category.key })),
      send,
    )
    if (topFailure !== undefined) {
      return failed(topFailure)
    }
    const children = pending.filter(({ parentKey }) => parentKey !== null && parentKey in created)
    const childFailure = await stage(
      children.map((each) => ({ ...each, key: each.category.key })),
      send,
    )
    if (childFailure !== undefined) {
      return failed(childFailure)
    }
  }

  const accountFailure = await stage(
    accounts.filter((account) => !(account.key in created)),
    (account) =>
      port.createAccount(id, {
        name: account.name,
        icon: account.icon,
        currency: account.currency,
        initialBalance: toDecimal(account.initialBalance),
      }),
  )
  if (accountFailure !== undefined) {
    return failed(accountFailure)
  }
  return { ok: true, workspaceId: id }
}
