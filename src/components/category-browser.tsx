import { ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AddCategoryTile, ArchivedCategories, CategoryMenu } from '@/components/category-actions'
import { ChildBadge, FoundGroups } from '@/components/category-grid'
import { CardHeader, EntityTile, TileGroup, type Ring } from '@/components/entity-tile'
import type { Category, CategoryKind } from '@/core/api'
import { childrenOf, lineage, rootOf, searchCategories, type CategoryOrder } from '@/core/categories'
import type { CategoryEditor } from '@/hooks/use-category-editor'
import { useLongPress } from '@/hooks/use-long-press'

// TileGroup's and this grid's grid-cols-4
const COLUMNS = 4

// The menu sits beside the tile, not in it: a button cannot hold another
function ManagedTile({
  category,
  categories,
  ring,
  editor,
  onClick,
  onGone,
}: {
  category: Category
  categories: Category[]
  ring: Ring
  editor: CategoryEditor | null
  onClick: () => void
  onGone: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const press = useLongPress(() => setMenuOpen(true))

  return (
    <div
      className="relative grid min-w-0 select-none [-webkit-touch-callout:none]"
      {...(editor ? press : undefined)}
    >
      <EntityTile
        entity={category}
        ring={ring}
        large
        badge={<ChildBadge count={childrenOf(categories, category.id).length} />}
        onClick={onClick}
      />
      {editor && (
        <CategoryMenu
          editor={editor}
          category={category}
          categories={categories}
          open={menuOpen}
          onOpenChange={setMenuOpen}
          onGone={onGone}
        />
      )}
    </div>
  )
}

// One card, as the operation form's picker: the branch's top level as tiles and, under it, a group for each
// level on the way down to the chosen category. Unlike the picker it shows everything in reading order, since
// a list being tidied should not hide or reorder itself by use. Without an editor it is read-only; with
// `maxDepth`, nothing is added below that level (the top level is 1); `order` replaces reading order.
export function CategoryBrowser({
  categories,
  kind,
  opened,
  open,
  editor,
  maxDepth,
  order,
}: {
  categories: Category[]
  kind: CategoryKind
  opened: Category | undefined
  open: (id: string | null) => void
  editor: CategoryEditor | null
  maxDepth?: number
  order?: CategoryOrder
}) {
  const [search, setSearch] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const { t } = useTranslation()
  const openedId = opened?.id

  useEffect(() => {
    if (openedId) {
      panel.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [openedId])

  const writable = editor !== null
  const root = rootOf(categories, kind)
  const chain = opened ? lineage(categories, opened.id) : []
  const onChain = new Set(chain.map((each) => each.id))
  const ringOf = (category: Category): Ring =>
    category.id === opened?.id ? 'full' : onChain.has(category.id) ? 'soft' : 'none'
  const upFromOpened = chain.at(-2)?.id ?? null

  // Tapping the chosen one again steps back up
  const choose = (category: Category) => {
    setSearch('')
    open(category.id === opened?.id ? upFromOpened : category.id)
  }
  const upFrom = (category: Category) => lineage(categories, category.id).at(-2)?.id ?? null
  const tile = (category: Category) => (
    <ManagedTile
      key={category.id}
      category={category}
      categories={categories}
      ring={ringOf(category)}
      editor={category.systemCode === null ? editor : null}
      onClick={() => choose(category)}
      onGone={() => {
        if (onChain.has(category.id)) {
          open(upFrom(category))
        }
      }}
    />
  )

  const query = search.trim()
  const found = searchCategories(categories, kind, query)
  const addsUnder = (parent: Category) =>
    writable && (maxDepth === undefined || lineage(categories, parent.id).length < maxDepth)
  // Others stays a leaf, so it opens no level of its own
  const levels = chain.filter(
    (each) => each.systemCode === null && (addsUnder(each) || childrenOf(categories, each.id).length > 0),
  )

  const topLevel = root ? childrenOf(categories, root.id, order) : []
  const cells = topLevel.map(tile)
  if (editor && root) {
    cells.unshift(<AddCategoryTile key="add" editor={editor} parent={root} />)
  }
  const openedAt = cells.findIndex((cell) => cell.key === chain[0]?.id)
  // The grid is always four across, so the panel can go straight under the tapped tile's row
  const rowEnd = openedAt < 0 ? cells.length : (Math.floor(openedAt / COLUMNS) + 1) * COLUMNS

  return (
    <section
      aria-label={t(`operations.kind.${kind}`)}
      className="flex flex-col gap-3 rounded-2xl border bg-card p-3"
    >
      <CardHeader
        title={t(`operations.kind.${kind}`)}
        search={search}
        onSearch={setSearch}
        label={t('operations.form.searchCategories')}
      />
      <div className="grid grid-cols-4 gap-x-2 gap-y-2 empty:hidden">
        {query ? found.top.map(tile) : cells.slice(0, rowEnd)}
        {opened && !query && (levels.length > 0 || opened.systemCode !== null) && (
          <div
            ref={panel}
            className="col-span-4 flex scroll-mb-24 flex-col gap-3 rounded-xl bg-muted/50 p-2 md:scroll-mb-4"
          >
            {levels.map((parent, index) => (
              <TileGroup
                key={parent.id}
                divided={index > 0}
                caption={
                  <>
                    <span className="truncate">{parent.name}</span>
                    <ChevronRight aria-hidden className="size-3 shrink-0" />
                  </>
                }
              >
                {editor && addsUnder(parent) && <AddCategoryTile editor={editor} parent={parent} />}
                {childrenOf(categories, parent.id, order).map(tile)}
              </TileGroup>
            ))}
            {opened.systemCode !== null && (
              <p className="px-1 text-sm text-muted-foreground">{t('categories.fixedText')}</p>
            )}
          </div>
        )}
        {!query && cells.slice(rowEnd)}
      </div>
      {!query && editor && (
        // Faded as far as AA allows: 85% of Muted Ink is about 4.7:1 on the card
        <p className="px-1 text-center text-[11px] text-muted-foreground/85 md:hidden">
          {editor.holdHint ?? t('categories.holdHint')}
        </p>
      )}
      {!query && <ArchivedCategories categories={categories} kind={kind} writable={writable} />}
      {query && (
        <>
          <FoundGroups found={found} tile={tile} />
          {found.top.length === 0 && found.below.length === 0 && (
            <p className="py-2 text-center text-sm text-muted-foreground">
              {t('operations.form.noCategory')}
            </p>
          )}
        </>
      )}
    </section>
  )
}
