import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AccountsPicker, CategoriesPicker } from '@/components/filter-menu'
import { Pending } from '@/components/panel'
import { Button } from '@/components/ui/button'
import { idsParam } from '@/core/statistics-filters'
import type { FeedFilters } from '@/hooks/use-feed-filters'

// The feed's filter row: accounts, categories, and whatever the page adds after them
export function FeedFilterBar({ filters, children }: { filters: FeedFilters; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <AccountsPicker
        workspaceId={filters.workspaceId}
        accounts={filters.accounts}
        picked={filters.accountIds}
        onPick={(ids) => filters.update('accounts', idsParam(ids))}
      />
      <CategoriesPicker
        workspaceId={filters.workspaceId}
        categories={filters.categories}
        picked={filters.categoryIds}
        onPick={(ids) => filters.update('categories', idsParam(ids))}
      />
      {children}
    </div>
  )
}

// In place of "No operations yet" when a filter emptied the feed: `Feed`'s `empty` when `filters.filtered`
export function FilteredEmpty({ filters }: { filters: FeedFilters }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-start gap-2">
      <Pending>{t('filters.matchNothing')}</Pending>
      <Button variant="outline" onClick={filters.clear}>
        {t('filters.clear')}
      </Button>
    </div>
  )
}
