import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useSearchParams } from 'react-router'
import { CategoryBrowser } from '@/components/category-browser'
import { Pending } from '@/components/panel'
import { KindToggle } from '@/components/form-header'
import { LoadError } from '@/components/load-error'
import { PageHeader } from '@/components/page-header'
import type { CategoryKind } from '@/core/api'
import { useCategories } from '@/hooks/use-categories'
import { useCoreCategoryEditor } from '@/hooks/use-category-editor'
import { useWorkspace } from '@/hooks/use-workspaces'
import { cn } from '@/lib/utils'

const BRANCHES: CategoryKind[] = ['EXPENSE', 'INCOME']

export function CategoriesPage() {
  // WorkspaceLayout renders this page only for a workspace id it has found
  const workspaceId = useParams().workspaceId!
  const workspace = useWorkspace(workspaceId)!
  const editor = useCoreCategoryEditor(workspace)
  const { data: categories, error, refetch } = useCategories(workspaceId)
  const [params, setParams] = useSearchParams()
  const [chosenKind, setChosenKind] = useState<CategoryKind>('EXPENSE')
  const { t } = useTranslation()

  const selectedId = params.get('category')
  const opened = categories?.find((each) => each.id === selectedId && each.parentId && !each.archived)
  const kind = opened?.kind ?? chosenKind
  // In the URL, so the phone's back gesture walks back up the tree
  const open = (id: string | null) => setParams(id ? { category: id } : {})

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('sections.categories')}
        actions={
          // A wide screen shows both branches, so there is nothing to switch
          <div className="md:hidden">
            <KindToggle
              value={kind}
              onChange={(next) => {
                setChosenKind(next)
                open(null)
              }}
              kinds={BRANCHES}
            />
          </div>
        }
      />
      {error ? (
        <LoadError title={t('errors.loadCategories')} error={error} onRetry={() => void refetch()} />
      ) : !categories ? (
        <Pending>{t('common.loading')}</Pending>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {BRANCHES.map((branch) => (
            <div key={branch} className={cn('min-w-0', branch !== kind && 'hidden md:block')}>
              <CategoryBrowser
                categories={categories}
                kind={branch}
                opened={opened?.kind === branch ? opened : undefined}
                open={open}
                editor={editor}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
