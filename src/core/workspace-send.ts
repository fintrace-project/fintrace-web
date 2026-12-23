import {
  api,
  dataOf,
  type Account,
  type Category,
  type CategoryTreeCreated,
  type CategoryTreeNode,
  type CategoryTreeTopNode,
  type Workspace,
} from './api'
import { toDecimal } from './decimal'
import { browserZone } from './time-zone'
import type { Draft, DraftAccount, DraftCategory } from './workspace-draft'

export interface SendPort {
  createWorkspace(body: { workspaceName: string; defaultCurrency: string }): Promise<Workspace>
  listCategories(workspaceId: string): Promise<Category[]>
  createTree(workspaceId: string, nodes: CategoryTreeTopNode[]): Promise<CategoryTreeCreated[]>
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
  createTree: async (workspaceId, nodes) =>
    dataOf(
      await api.POST('/api/v1/workspaces/{workspaceId}/categories/tree', {
        params: { path: { workspaceId } },
        body: { nodes },
      }),
    ).items,
  createAccount: async (workspaceId, body) =>
    dataOf(
      await api.POST('/api/v1/workspaces/{workspaceId}/accounts', {
        params: { path: { workspaceId }, query: { timeZone: browserZone() } },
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

interface Branch {
  root: 'EXPENSE_ROOT' | 'INCOME_ROOT'
  tree: DraftCategory[]
}

const branchesOf = (draft: Draft): Branch[] => [
  ...(draft.skipped.expense ? [] : [{ root: 'EXPENSE_ROOT' as const, tree: draft.expense }]),
  ...(draft.skipped.income ? [] : [{ root: 'INCOME_ROOT' as const, tree: draft.income }]),
]

const flatten = (tree: DraftCategory[]): DraftCategory[] =>
  tree.flatMap((category) => [category, ...flatten(category.children)])

const categoriesOf = (draft: Draft): DraftCategory[] => branchesOf(draft).flatMap(({ tree }) => flatten(tree))

const toNode = (category: DraftCategory): CategoryTreeNode => ({
  name: category.name,
  icon: category.icon,
  children: category.children.map(toNode),
})

const accountsOf = (draft: Draft): DraftAccount[] => (draft.skipped.accounts ? [] : draft.accounts)

export const totalOf = (draft: Draft): number => 1 + categoriesOf(draft).length + accountsOf(draft).length

const asError = (reason: unknown) => (reason instanceof Error ? reason : new Error(String(reason)))

export async function sendDraft(
  draft: Draft,
  port: SendPort,
  state: SendState = { workspaceId: null, created: {} },
  onSent?: (sent: number) => void,
): Promise<SendOutcome> {
  const created = { ...state.created }
  let workspaceId = state.workspaceId
  const categories = categoriesOf(draft)
  const accounts = accountsOf(draft)
  const count = () => (workspaceId ? 1 : 0) + Object.keys(created).length

  const failed = (error: unknown): SendOutcome => ({
    ok: false,
    state: { workspaceId, created },
    error: asError(error),
    unsent: [
      ...categories.filter((category) => !(category.key in created)).map((category) => category.name),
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

  if (categories.some((category) => !(category.key in created))) {
    try {
      const roots = await port.listCategories(id)
      const rootId = (code: Branch['root']) => roots.find((category) => category.systemCode === code)!.id
      const branches = branchesOf(draft)
      const tops = branches.flatMap(({ tree }) => tree)
      const answered = await port.createTree(
        id,
        branches.flatMap(({ root, tree }) =>
          tree.map((category) => ({ ...toNode(category), parentId: rootId(root) })),
        ),
      )
      const record = (tree: DraftCategory[], nodes: CategoryTreeCreated[]) =>
        tree.forEach((category, index) => {
          created[category.key] = nodes[index]!.category.id
          record(category.children, nodes[index]!.children)
        })
      record(tops, answered)
      onSent?.(count())
    } catch (error) {
      return failed(error)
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
