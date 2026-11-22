import { X } from 'lucide-react'
import { Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useSearchParams } from 'react-router'
import { Feed } from '@/components/feed'
import { OperationLoader } from '@/components/operation-dialog'
import { PageHeader } from '@/components/page-header'
import { Pending } from '@/components/panel'
import { formatFeedDay } from '@/core/format'
import { isWritable } from '@/core/workspaces'
import { useResetFeed, useWorkspaceFeed } from '@/hooks/use-feed'
import { useWorkspace } from '@/hooks/use-workspaces'
import { FormHost } from '@/lib/form-host'

const DAY = /^\d{4}-\d{2}-\d{2}$/

// The phone's daily page, where entry lands: the add-operation form on the page, the workspace's feed under it
export function OperationsPage() {
  // WorkspaceLayout renders this page only for a workspace id it has found
  const workspaceId = useParams().workspaceId!
  const workspace = useWorkspace(workspaceId)!
  // `?day=YYYY-MM-DD` narrows the feed to that day, as the heatmap's "Open in feed" asks; anything else is ignored
  const [search, setSearch] = useSearchParams()
  const asked = search.get('day')
  const day = asked && DAY.test(asked) ? asked : undefined
  const feed = useWorkspaceFeed(workspaceId, day)
  const toHead = useResetFeed(workspaceId, undefined, day)
  const { t } = useTranslation()
  // Each save starts a fresh form, dated now, by mounting it anew
  const [saved, setSaved] = useState(0)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('sections.operations')} />
      {isWritable(workspace) && (
        <FormHost.Provider value="page">
          <Suspense fallback={<Pending>{t('common.loading')}</Pending>}>
            <OperationLoader
              key={saved}
              workspace={workspace}
              accountId={undefined}
              operation={undefined}
              template={undefined}
              transfer={undefined}
              transferTemplate={undefined}
              compensation={undefined}
              onDone={() => setSaved((count) => count + 1)}
            />
          </Suspense>
        </FormHost.Provider>
      )}
      <section aria-labelledby="operations-feed" className="flex min-w-0 flex-col gap-3">
        <h2 id="operations-feed" className="text-base font-bold">
          {t('operations.feed')}
        </h2>
        {day && (
          <div className="flex items-center gap-1 self-start rounded-full border bg-card py-0.5 pr-1 pl-3 text-sm font-semibold">
            {t('feed.onDay', { date: formatFeedDay(day) })}
            <button
              type="button"
              aria-label={t('feed.allDays')}
              onClick={() => setSearch({})}
              className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        )}
        <Feed workspaceId={workspaceId} feed={feed} toHead={toHead} />
      </section>
    </div>
  )
}
