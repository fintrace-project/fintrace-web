import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { Feed } from '@/components/feed'
import { FeedFilterBar, FilteredEmpty } from '@/components/feed-filters'
import { PageHeader } from '@/components/page-header'
import { formatFeedDay } from '@/core/format'
import { useFeedFilters } from '@/hooks/use-feed-filters'

// The phone's feed of the whole workspace; adding is the tab bar's +
export function OperationsPage() {
  // WorkspaceLayout renders this page only for a workspace id it has found
  const workspaceId = useParams().workspaceId!
  const filters = useFeedFilters(workspaceId, { day: true })
  const { day } = filters
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('sections.operations')} />
      <section aria-labelledby="operations-feed" className="flex min-w-0 flex-col gap-3">
        <h2 id="operations-feed" className="text-base font-bold">
          {t('operations.feed')}
        </h2>
        <FeedFilterBar filters={filters}>
          {day && (
            <div className="flex items-center gap-1 self-start rounded-full border bg-card py-0.5 pr-1 pl-3 text-sm font-semibold sm:self-auto">
              {t('feed.onDay', { date: formatFeedDay(day) })}
              <button
                type="button"
                aria-label={t('feed.allDays')}
                onClick={() => filters.update('day', undefined)}
                className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          )}
        </FeedFilterBar>
        <Feed
          workspaceId={workspaceId}
          feed={filters.feed}
          filter={filters}
          toHead={filters.toHead}
          empty={filters.filtered ? <FilteredEmpty filters={filters} /> : undefined}
        />
      </section>
    </div>
  )
}
