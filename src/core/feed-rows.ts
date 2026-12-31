import type { AccountFeedItem, CurrencyAmounts, WorkspaceFeedItem } from '@/core/api'
import { localDateOf } from '@/core/time-zone'

type FeedItem = WorkspaceFeedItem | AccountFeedItem
export type OperationItem = Extract<FeedItem, { type: 'OPERATION' }>
export type DifferenceItem = Extract<FeedItem, { type: 'DIFFERENCE' }>

export type FeedRow =
  { kind: 'ITEM'; item: FeedItem; difference?: DifferenceItem } | { kind: 'RUN'; items: OperationItem[] }

// The feed by day, each item on its date as written, never the reader's (§6.5). Rows come newest instant
// first, so rows written at different offsets can bring a date back after another: it rejoins its panel.
export function feedDays<T extends { occurredAt: string }>(items: T[]): { day: string; items: T[] }[] {
  const days = new Map<string, T[]>()
  for (const item of items) {
    const day = localDateOf(item.occurredAt)
    days.set(day, [...(days.get(day) ?? []), item])
  }
  return [...days].map(([day, ofDay]) => ({ day, items: ofDay }))
}

// The date is the caller's: it passes one day's items
const sameRun = (a: OperationItem, b: OperationItem) =>
  a.categoryId === b.categoryId &&
  a.accountId === b.accountId &&
  a.kind === b.kind &&
  a.currency === b.currency

// One day's items as the rows they show as: consecutive operations of one category, account, kind and
// currency collapsed into a run, anything else on its own row. A difference is a row of its own under its
// anchor, which also holds it to mark itself. Anything between operations ends a run, so a difference is
// never hidden inside one.
export function feedRows(items: FeedItem[]): FeedRow[] {
  const rows: FeedRow[] = []
  for (const item of items) {
    const last = rows.at(-1)
    if (item.type === 'DIFFERENCE' && last?.kind === 'ITEM' && last.item.type === 'BALANCE_ANCHOR') {
      last.difference = item
      rows.push({ kind: 'ITEM', item })
    } else if (item.type === 'OPERATION' && last?.kind === 'RUN' && sameRun(last.items[0]!, item)) {
      last.items.push(item)
    } else if (
      item.type === 'OPERATION' &&
      last?.kind === 'ITEM' &&
      last.item.type === 'OPERATION' &&
      sameRun(last.item, item)
    ) {
      rows[rows.length - 1] = { kind: 'RUN', items: [last.item, item] }
    } else {
      rows.push({ kind: 'ITEM', item })
    }
  }
  return rows
}

// Core's amounts have four decimal places. Summed as integers, or adding floats would drift. For showing
// only: these are the only sums the client does, of what is on screen, and they are never sent anywhere.
const SCALE = 10_000

export const runTotal = (items: OperationItem[]) =>
  items.reduce((sum, item) => sum + Math.round(item.amount * SCALE), 0) / SCALE

interface Spent {
  currency: string
  amount: number
}

// A day's expenses as Core counts them: one converted figure, or each currency's own when a rate is missing, since a
// partial total would read as the whole. Nothing spent is an empty list.
export function spentIn({ byCurrency, converted }: CurrencyAmounts): Spent[] {
  const own = byCurrency.filter((each) => each.total !== 0)
  if (own.length === 0) return []
  if (converted && own.every((each) => converted.coveredCurrencies.includes(each.currency))) {
    return [{ currency: converted.currency, amount: converted.total }]
  }
  return own.map(({ currency, total }) => ({ currency, amount: total }))
}

// The same per currency from the rows on screen, where Core's figure cannot be had. Transfers are left out
export function spentOnScreen(items: FeedItem[]): Spent[] {
  const totals = new Map<string, number>()
  for (const item of items) {
    if (item.type === 'OPERATION' && item.kind === 'EXPENSE') {
      totals.set(item.currency, (totals.get(item.currency) ?? 0) + Math.round(item.amount * SCALE))
    }
  }
  return [...totals].map(([currency, total]) => ({ currency, amount: total / SCALE }))
}
