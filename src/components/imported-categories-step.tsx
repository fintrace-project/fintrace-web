import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CategoryBrowser } from '@/components/category-browser'
import { LoadError } from '@/components/load-error'
import { Pending } from '@/components/panel'
import type { Workspace } from '@/core/api'
import { useCategories } from '@/hooks/use-categories'
import { useCoreCategoryEditor } from '@/hooks/use-category-editor'

// One branch of a workspace's categories as Core holds them, on the Categories page's tiles with its editor
export function ImportedCategoriesStep({
  workspace,
  branch,
}: {
  workspace: Workspace
  branch: 'expense' | 'income'
}) {
  // In local state, not the URL: the wizard's own steps are not in the URL either
  const [openedId, setOpenedId] = useState<string | null>(null)
  const editor = useCoreCategoryEditor(workspace)
  const { data: categories, error, refetch } = useCategories(workspace.id)
  const { t } = useTranslation()
  const kind = branch === 'expense' ? 'EXPENSE' : 'INCOME'
  const opened = categories?.find((each) => each.id === openedId && each.parentId && !each.archived)

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {t(
          branch === 'expense'
            ? 'workspaceNew.imported.expenseCaption'
            : 'workspaceNew.imported.incomeCaption',
        )}
      </p>
      {error ? (
        <LoadError title={t('errors.loadCategories')} error={error} onRetry={() => void refetch()} />
      ) : !categories ? (
        <Pending>{t('common.loading')}</Pending>
      ) : (
        <CategoryBrowser
          categories={categories}
          kind={kind}
          opened={opened}
          open={setOpenedId}
          editor={editor}
        />
      )}
    </div>
  )
}
