import { useTranslation } from 'react-i18next'
import { AccountsPanel } from '@/components/accounts-panel'
import { ImportedCategoriesStep } from '@/components/imported-categories-step'
import { Panel, Pending } from '@/components/panel'
import { Button } from '@/components/ui/button'
import { useWorkspace } from '@/hooks/use-workspaces'

// What the import brought, as Core holds it: every change is saved at once, so Next is also the skip. Without
// `onNext`, the last step, Open workspace takes its place.
export default function ImportedReview({
  workspaceId,
  name,
  shows,
  onBack,
  onNext,
  onOpen,
}: {
  workspaceId: string
  name: string
  shows: 'expense' | 'income' | 'accounts'
  onBack: () => void
  onNext: (() => void) | undefined
  onOpen: () => void
}) {
  // The list is refetched after the import; until it has the workspace, there is nothing to edit against
  const workspace = useWorkspace(workspaceId)
  const { t } = useTranslation()

  return (
    <Panel title={name}>
      {!workspace ? (
        <Pending>{t('common.loading')}</Pending>
      ) : shows === 'accounts' ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted-foreground">{t('workspaceNew.imported.accountsCaption')}</p>
          <AccountsPanel workspace={workspace} linked={false} />
        </div>
      ) : (
        <ImportedCategoriesStep
          // Its own instance per branch, so the opened category and a search never carry over to the other
          key={shows}
          workspace={workspace}
          branch={shows}
        />
      )}
      <div className="flex flex-wrap items-center gap-2 border-t pt-3">
        <Button type="button" variant="outline" onClick={onBack} className="h-11">
          {t('workspaceNew.back')}
        </Button>
        <span className="flex-1" />
        {onNext ? (
          <>
            <Button type="button" variant="outline" onClick={onOpen} className="h-11">
              {t('workspaceNew.open')}
            </Button>
            <Button type="button" onClick={onNext} className="h-11 px-5 font-bold">
              {t('workspaceNew.next')}
            </Button>
          </>
        ) : (
          <Button type="button" onClick={onOpen} className="h-11 px-5 font-bold">
            {t('workspaceNew.open')}
          </Button>
        )}
      </div>
    </Panel>
  )
}
