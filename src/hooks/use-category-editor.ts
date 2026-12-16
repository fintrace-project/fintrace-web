import { useTranslation } from 'react-i18next'
import type { Category, Workspace } from '@/core/api'
import { useArchiveCategory, useCreateCategory, useReviseCategory } from '@/hooks/use-category-mutations'

// Where a name is going: under which parent, and in place of which category's own name when renaming
export interface NamePlace {
  parentId: string
  selfId?: string
}

// What the category tiles can do to the categories they show, and where it lands: Core for a workspace's
// categories, a draft for a new workspace's. Each action settles once done, and fails with what to show.
export interface CategoryEditor {
  create: (parent: Category, name: string, icon: string | null) => Promise<Category>
  edit: (category: Category, change: { name: string; icon: string | null }) => Promise<unknown>
  // Each left out, the menu offers no such item
  move?: (category: Category, parentId: string) => Promise<unknown>
  // Asked first, and undone from the Archived list
  archive?: (category: Category) => Promise<unknown>
  // At once, with its subtree, where nothing has been sent that a confirmation would protect
  remove?: (category: Category) => void
  // Under the title of the dialog creating one
  createNote?: string
  // What is wrong with a name where it is going, checked before the action; Core's own 400 is shown as it comes
  checkName?: (name: string, place: NamePlace) => string | null
  // Under the tiles on a phone, naming what a long press offers, in place of the Categories page's
  holdHint?: string
}

// Null where Core refuses every write: an archived workspace, and one mid-import
export function useCoreCategoryEditor(workspace: Workspace): CategoryEditor | null {
  const create = useCreateCategory(workspace.id)
  const revise = useReviseCategory(workspace.id)
  const archive = useArchiveCategory(workspace.id)
  const { t } = useTranslation()

  if (workspace.status !== 'NEW' && workspace.status !== 'ACTIVE') {
    return null
  }
  return {
    create: (parent, name, icon) => create.mutateAsync({ name, parentId: parent.id, icon }),
    edit: (category, change) => revise.mutateAsync({ category, change }),
    move: (category, parentId) => revise.mutateAsync({ category, change: { parentId } }),
    archive: (category) => archive.mutateAsync(category),
    createNote: workspace.status === 'NEW' ? t('categories.create.closesImport') : undefined,
  }
}
