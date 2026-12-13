import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { parseIds } from '@/core/statistics-filters'
import { useAccounts } from '@/hooks/use-accounts'
import { useCategories } from '@/hooks/use-categories'
import { useResetFeed, useWorkspaceFeed } from '@/hooks/use-feed'

const DAY = /^\d{4}-\d{2}-\d{2}$/
const KEYS = ['day', 'accounts', 'categories']

// The workspace's feed as the address narrows it: `?accounts=` and `?categories=`, so a reload or the back button
// keeps them, and with `day`, `?day=YYYY-MM-DD` as the heatmap's "Open in feed" asks, anything else ignored
export function useFeedFilters(workspaceId: string, { day: withDay = false } = {}) {
  const [search, setSearch] = useSearchParams()
  const asked = withDay ? search.get('day') : null
  const day = asked && DAY.test(asked) ? asked : undefined
  const accounts = useAccounts(workspaceId)
  const categories = useCategories(workspaceId)
  const accountsAsked = search.get('accounts')
  const categoriesAsked = search.get('categories')
  const accountIds = useMemo(
    () =>
      parseIds(
        accountsAsked,
        accounts.data?.map((account) => account.id),
      ),
    [accountsAsked, accounts.data],
  )
  const categoryIds = useMemo(
    () =>
      parseIds(
        categoriesAsked,
        categories.data?.map((category) => category.id),
      ),
    [categoriesAsked, categories.data],
  )
  const filter = { day, accountIds, categoryIds }
  // An id is checked against the workspace's before it is sent, so a stale link is never a 400
  const known = (!accountsAsked || !!accounts.data) && (!categoriesAsked || !!categories.data)

  return {
    workspaceId,
    day,
    accounts: accounts.data,
    categories: categories.data,
    accountIds,
    categoryIds,
    filtered: !!day || accountIds.length > 0 || categoryIds.length > 0,
    feed: useWorkspaceFeed(workspaceId, filter, known),
    toHead: useResetFeed(workspaceId, undefined, filter),
    update: (key: 'day' | 'accounts' | 'categories', value: string | undefined) =>
      setSearch((params) => {
        if (value) params.set(key, value)
        else params.delete(key)
        return params
      }),
    clear: () =>
      setSearch((params) => {
        KEYS.forEach((key) => params.delete(key))
        return params
      }),
  }
}

export type FeedFilters = ReturnType<typeof useFeedFilters>
