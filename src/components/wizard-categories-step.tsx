import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CategoryBrowser } from '@/components/category-browser'
import { listedOrder, siblingNamed } from '@/core/categories'
import { nameProblem } from '@/core/names'
import {
  addCategory,
  draftCategories,
  draftRootId,
  removeCategory,
  editCategory,
  type DraftCategory,
} from '@/core/workspace-draft'
import type { CategoryEditor } from '@/hooks/use-category-editor'

// Two levels, as the sender sends them until Core's tree endpoint (4.32)
const MAX_DEPTH = 2

// One branch of the draft on the Categories page's tiles, every change kept in the draft until Create
export function WizardCategoriesStep({
  branch,
  tree,
  onChange,
}: {
  branch: 'expense' | 'income'
  tree: DraftCategory[]
  onChange: (tree: DraftCategory[]) => void
}) {
  const [openedId, setOpenedId] = useState<string | null>(null)
  const { t } = useTranslation()
  const kind = branch === 'expense' ? 'EXPENSE' : 'INCOME'
  const categories = draftCategories(tree, kind)
  const opened = categories.find((each) => each.id === openedId && each.parentId)

  const editor: CategoryEditor = {
    create: async (parent, name, icon) => {
      const key = crypto.randomUUID()
      const parentKey = parent.id === draftRootId(kind) ? null : parent.id
      const next = addCategory(tree, parentKey, { key, name, icon, children: [] })
      onChange(next)
      return draftCategories(next, kind).find((each) => each.id === key)!
    },
    edit: async (category, change) => onChange(editCategory(tree, category.id, change)),
    remove: (category) => onChange(removeCategory(tree, category.id)),
    checkName: (name, { parentId, selfId }) => {
      const problem =
        nameProblem(name) ?? (siblingNamed(categories, parentId, name, selfId) ? 'duplicate' : null)
      return problem && t(`workspaceNew.nameProblem.${problem}`)
    },
    holdHint: t('workspaceNew.categories.holdHint'),
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {t(
          branch === 'expense'
            ? 'workspaceNew.categories.expenseCaption'
            : 'workspaceNew.categories.incomeCaption',
        )}
      </p>
      <CategoryBrowser
        categories={categories}
        kind={kind}
        opened={opened}
        open={setOpenedId}
        editor={editor}
        maxDepth={MAX_DEPTH}
        // The default tree's own order, the most used first; an added category goes last among its siblings
        order={listedOrder(categories)}
      />
    </div>
  )
}
