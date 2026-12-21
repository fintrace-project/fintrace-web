// What a new workspace started empty is drafted as before anything is sent: its category tree and its first
// accounts. Nothing here talks to Core; workspace-send.ts does.

import type { Category, CategoryKind } from './api'
import { systemName } from './categories'
import { t } from './i18n'
import type messages from './i18n/en.yml'

export interface DraftCategory {
  key: string
  name: string
  icon: string | null
  children: DraftCategory[]
}

export interface DraftAccount {
  key: string
  name: string
  icon: string | null
  currency: string
  initialBalance: string
  // A seeded account no one has edited moves with the workspace's currency
  followsCurrency: boolean
}

export interface Draft {
  name: string
  currency: string
  start: 'empty' | 'import'
  expense: DraftCategory[]
  income: DraftCategory[]
  accounts: DraftAccount[]
  skipped: { expense: boolean; income: boolean; accounts: boolean }
}

export const NAME_MAX = 30

export type NameProblem = 'required' | 'tooLong' | 'characters'

// Core's NAME_PATTERN (§4.13.2), so a name is refused here rather than halfway through sending
const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N}\p{M} \-_[\]()',’&#@№]*$/u

// The first of "My finances", "My finances 2", … none of the user's workspaces is called; Core would accept a clash
export function defaultName(taken: readonly string[]): string {
  const names = new Set(taken.map((name) => name.trim().toLocaleLowerCase()))
  const free = (name: string) => !names.has(name.toLocaleLowerCase())
  const base = t('workspaceNew.defaultName')
  if (free(base)) {
    return base
  }
  for (let n = 2; ; n++) {
    const numbered = t('workspaceNew.defaultNameNumbered', { n })
    if (free(numbered)) {
      return numbered
    }
  }
}

export function nameProblem(name: string): NameProblem | null {
  if (name.trim() === '') {
    return 'required'
  }
  if (name.length > NAME_MAX) {
    return 'tooLong'
  }
  return NAME_PATTERN.test(name) ? null : 'characters'
}

interface DefaultCategory {
  name: keyof (typeof messages)['workspaceNew']['defaultCategories']
  icon: string
  children?: DefaultCategory[]
}

// Generic names only, never taken from a real dump, each a message key; the icons are names from Core's icon
// set (§4.7). Each level is in the order the wizard shows it, the most used first.
const DEFAULT_EXPENSE: DefaultCategory[] = [
  {
    name: 'food',
    icon: 'icon.food.restaurant',
    children: [
      { name: 'groceries', icon: 'icon.food.groceries' },
      { name: 'cafes', icon: 'icon.food.cafe' },
      { name: 'restaurants', icon: 'icon.food.restaurant' },
      { name: 'delivery', icon: 'icon.food.delivery' },
    ],
  },
  {
    name: 'home',
    icon: 'icon.home.house',
    children: [
      { name: 'rent', icon: 'icon.home.rent' },
      { name: 'utilities', icon: 'icon.home.utilities' },
      { name: 'internet', icon: 'icon.home.internet' },
      { name: 'mobilePhone', icon: 'icon.home.phone' },
      { name: 'repairs', icon: 'icon.home.repair' },
      { name: 'appliances', icon: 'icon.home.appliances' },
    ],
  },
  {
    name: 'transport',
    icon: 'icon.transport.vehicle',
    children: [
      { name: 'fuel', icon: 'icon.transport.fuel' },
      { name: 'publicTransport', icon: 'icon.transport.public-transport' },
      { name: 'taxi', icon: 'icon.transport.taxi' },
      { name: 'parking', icon: 'icon.transport.parking' },
      { name: 'carService', icon: 'icon.transport.car-service' },
    ],
  },
  {
    name: 'health',
    icon: 'icon.health.medical',
    children: [
      { name: 'pharmacy', icon: 'icon.health.pharmacy' },
      { name: 'doctor', icon: 'icon.health.doctor' },
      { name: 'dental', icon: 'icon.health.dental' },
      { name: 'fitness', icon: 'icon.health.fitness' },
    ],
  },
  {
    name: 'family',
    icon: 'icon.family.relatives',
    children: [
      { name: 'kids', icon: 'icon.family.kids' },
      { name: 'pets', icon: 'icon.family.pets' },
      { name: 'partner', icon: 'icon.family.partner' },
      { name: 'relatives', icon: 'icon.family.relatives' },
    ],
  },
  {
    name: 'personalCare',
    icon: 'icon.personal.beauty',
    children: [
      { name: 'hairdresser', icon: 'icon.personal.beauty' },
      { name: 'cosmetics', icon: 'icon.shopping.purchases' },
      { name: 'beautySalon', icon: 'icon.personal.beauty' },
      { name: 'accessories', icon: 'icon.shopping.accessories' },
      { name: 'jewelry', icon: 'icon.shopping.jewelry' },
    ],
  },
  { name: 'clothes', icon: 'icon.shopping.clothes' },
  {
    name: 'entertainment',
    icon: 'icon.entertainment.events',
    children: [
      { name: 'cinema', icon: 'icon.entertainment.cinema' },
      { name: 'hobbies', icon: 'icon.leisure.hobby' },
    ],
  },
  {
    name: 'subscriptions',
    icon: 'icon.online.subscriptions',
    children: [
      { name: 'streaming', icon: 'icon.online.streaming' },
      { name: 'software', icon: 'icon.online.software' },
    ],
  },
  {
    name: 'travel',
    icon: 'icon.travel.trip',
    children: [
      { name: 'hotels', icon: 'icon.travel.hotel' },
      { name: 'flights', icon: 'icon.transport.flight' },
      { name: 'excursions', icon: 'icon.travel.sightseeing' },
      { name: 'attractions', icon: 'icon.entertainment.attractions' },
      { name: 'museums', icon: 'icon.travel.museum' },
      { name: 'souvenirs', icon: 'icon.giving.gift' },
      { name: 'documents', icon: 'icon.personal.documents' },
    ],
  },
  {
    name: 'gifts',
    icon: 'icon.giving.gift',
    children: [
      { name: 'celebrations', icon: 'icon.entertainment.party' },
      { name: 'flowers', icon: 'icon.leisure.flowers' },
      { name: 'charity', icon: 'icon.giving.charity' },
    ],
  },
  { name: 'education', icon: 'icon.leisure.education' },
  {
    name: 'feesAndTaxes',
    icon: 'icon.finance.taxes',
    children: [
      { name: 'taxes', icon: 'icon.finance.taxes' },
      { name: 'insurance', icon: 'icon.finance.insurance' },
      { name: 'fees', icon: 'icon.finance.fees' },
      { name: 'fines', icon: 'icon.finance.fines' },
    ],
  },
]

const DEFAULT_INCOME: DefaultCategory[] = [
  { name: 'salary', icon: 'icon.work.salary' },
  { name: 'bonus', icon: 'icon.work.bonus' },
  { name: 'freelance', icon: 'icon.work.freelance' },
  { name: 'transfer', icon: 'icon.finance.exchange' },
  { name: 'gifts', icon: 'icon.giving.gift' },
  { name: 'interest', icon: 'icon.finance.interest' },
  { name: 'cashback', icon: 'icon.finance.cashback' },
  { name: 'investments', icon: 'icon.finance.investment' },
  { name: 'rentalIncome', icon: 'icon.work.rental' },
]

// Each at a recorded zero: a balance typed in the wizard is the one sent, not filled in later
const DEFAULT_ACCOUNTS: { name: keyof (typeof messages)['workspaceNew']['defaultAccounts']; icon: string }[] =
  [
    { name: 'current', icon: 'icon.finance.card' },
    { name: 'savings', icon: 'icon.finance.safe' },
    { name: 'cash', icon: 'icon.finance.cash' },
  ]

const draftOf = (tree: DefaultCategory[], newKey: () => string): DraftCategory[] =>
  tree.map(({ name, icon, children = [] }) => ({
    key: newKey(),
    name: t(`workspaceNew.defaultCategories.${name}`),
    icon,
    children: draftOf(children, newKey),
  }))

export function newDraft(currency: string, newKey: () => string = () => crypto.randomUUID()): Draft {
  return {
    name: '',
    currency,
    start: 'empty',
    expense: draftOf(DEFAULT_EXPENSE, newKey),
    income: draftOf(DEFAULT_INCOME, newKey),
    accounts: DEFAULT_ACCOUNTS.map(({ name, icon }) => ({
      key: newKey(),
      name: t(`workspaceNew.defaultAccounts.${name}`),
      icon,
      currency,
      initialBalance: '0',
      followsCurrency: true,
    })),
    skipped: { expense: false, income: false, accounts: false },
  }
}

export function editAccount(
  accounts: DraftAccount[],
  key: string,
  change: Omit<DraftAccount, 'key' | 'followsCurrency'>,
): DraftAccount[] {
  return accounts.map((account) =>
    account.key === key ? { ...account, ...change, key, followsCurrency: false } : account,
  )
}

export function withCurrency(draft: Draft, currency: string): Draft {
  return {
    ...draft,
    currency,
    accounts: draft.accounts.map((account) => (account.followsCurrency ? { ...account, currency } : account)),
  }
}

const iconsOf = (tree: DefaultCategory[]): string[] =>
  tree.flatMap(({ icon, children = [] }) => [icon, ...iconsOf(children)])

export const defaultIcons = (): string[] => [
  ...new Set([
    ...iconsOf([...DEFAULT_EXPENSE, ...DEFAULT_INCOME]),
    ...DEFAULT_ACCOUNTS.map(({ icon }) => icon),
  ]),
]

export function addCategory(
  tree: DraftCategory[],
  parentKey: string | null,
  added: DraftCategory,
): DraftCategory[] {
  if (parentKey === null) {
    return [...tree, added]
  }
  return tree.map((category) =>
    category.key === parentKey
      ? { ...category, children: [...category.children, added] }
      : { ...category, children: addCategory(category.children, parentKey, added) },
  )
}

export function editCategory(
  tree: DraftCategory[],
  key: string,
  change: { name: string; icon: string | null },
): DraftCategory[] {
  return tree.map((category) =>
    category.key === key
      ? { ...category, ...change }
      : { ...category, children: editCategory(category.children, key, change) },
  )
}

export function removeCategory(tree: DraftCategory[], key: string): DraftCategory[] {
  return tree
    .filter((category) => category.key !== key)
    .map((category) => ({ ...category, children: removeCategory(category.children, key) }))
}

// The stand-in for the branch's root, which Core seeds with the workspace and the draft never holds
export const draftRootId = (kind: CategoryKind) => `draft-${kind}_ROOT`

// One branch of the draft as the categories the category tiles show: each key is its id, under a stand-in root.
// Others is left out: Core seeds it whatever the draft holds, and nothing in it can be edited here. What the
// tiles never read is left blank.
export function draftCategories(tree: DraftCategory[], kind: CategoryKind): Category[] {
  const category = (
    id: string,
    parentId: string | null,
    name: string,
    icon: string | null,
    systemCode: Category['systemCode'] = null,
  ): Category => ({
    id,
    workspaceId: '',
    parentId,
    name,
    kind,
    archived: false,
    systemCode,
    icon,
    recordedAt: '',
  })
  const walk = (nodes: DraftCategory[], parentId: string): Category[] =>
    nodes.flatMap((node) => [
      category(node.key, parentId, node.name, node.icon),
      ...walk(node.children, node.key),
    ])
  const rootId = draftRootId(kind)
  return [category(rootId, null, systemName(`${kind}_ROOT`), null, `${kind}_ROOT`), ...walk(tree, rootId)]
}
