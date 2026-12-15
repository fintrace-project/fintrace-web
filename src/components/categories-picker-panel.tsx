import { ChevronDown, LayoutGrid, Search } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityIcon } from '@/components/entity-icon'
import { TriCheckbox } from '@/components/tri-checkbox'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { Category, CategoryKind, CurrencyAmounts } from '@/core/api'
import { coveredBy, filterChildren, lineage, pickOfTicks, retick, rootOf, subtreeOf } from '@/core/categories'
import { amountIn } from '@/core/category-breakdown'
import { formatMoney } from '@/core/format'
import { tickedOf } from '@/core/ticks'
import { useCategoryTotals } from '@/hooks/use-category-totals'
import { useWorkspace } from '@/hooks/use-workspaces'
import { accentOf } from '@/lib/accent'
import { cn } from '@/lib/utils'

const KINDS = ['EXPENSE', 'INCOME'] as const

// The categories picker's popover: one branch at a time as a tree, each category ticked with everything under it,
// and each one's all-time total from Core in the workspace's currency. The ticks, across both branches, are a draft
// until Apply. Mounted on opening, so the draft starts from what is applied.
export default function CategoriesPickerPanel({
  workspaceId,
  categories,
  picked,
  onApply,
}: {
  workspaceId: string
  categories: Category[]
  picked: string[]
  onApply: (ids: string[]) => void
}) {
  const { t } = useTranslation()
  // WorkspaceLayout renders the feed only for a workspace it has found
  const currency = useWorkspace(workspaceId)!.defaultCurrency
  const pickedCategories = categories.filter((category) => picked.includes(category.id))
  const [withArchived, setWithArchived] = useState(() =>
    pickedCategories.some((category) => category.archived),
  )
  const listedOf = (archived: boolean) => categories.filter((category) => archived || !category.archived)
  const listed = listedOf(withArchived)
  const everything = (among: Category[]) =>
    among.filter((category) => category.parentId).map((each) => each.id)
  const [draft, setDraft] = useState(() =>
    picked.length === 0 ? everything(listed) : [...coveredBy(listed, picked)],
  )
  const [kind, setKind] = useState<CategoryKind>(pickedCategories[0]?.kind ?? 'EXPENSE')
  const [query, setQuery] = useState('')
  // Open at first: the top-level categories partly ticked
  const [expanded, setExpanded] = useState(() =>
    listed
      .filter((category) => rootOf(listed, category.kind)?.id === category.parentId)
      .filter((category) => tickedOf(subtreeOf(listed, category.id), draft) === 'some')
      .map((category) => category.id),
  )
  const totals = useCategoryTotals(workspaceId, kind, currency).data?.rows
  const figureOf = (amounts: CurrencyAmounts) => amounts.converted?.total ?? amountIn(amounts, currency)
  const totalOf = (id: string) => {
    const row = totals?.find((each) => each.categoryId === id)
    const figure = row && figureOf(row.total)
    return figure === undefined ? undefined : formatMoney(figure, currency)
  }

  const root = rootOf(listed, kind)
  const branch = root ? subtreeOf(listed, root.id).filter((id) => id !== root.id) : []
  const needle = query.trim().toLocaleLowerCase()
  const searching = needle.length > 0
  // Searching, the matches show under their parents
  const shown = new Set(
    listed
      .filter((category) => category.kind === kind && category.name.toLocaleLowerCase().includes(needle))
      .flatMap((category) => lineage(listed, category.id).map((each) => each.id)),
  )
  const name = (category: Category) =>
    category.archived ? t('filters.archivedCategory', { name: category.name }) : category.name
  const hasArchived = categories.some((category) => category.archived)
  // Hidden again, the archived ones leave the draft: nothing is applied that cannot be seen
  const toggleArchived = () => {
    if (withArchived) {
      const visible = new Set(listedOf(false).map((category) => category.id))
      setDraft((ids) => ids.filter((id) => visible.has(id)))
    }
    setWithArchived(!withArchived)
  }
  const selected = draft.filter((id) => !listed.some((category) => category.parentId === id)).length

  const node = (category: Category, depth: number): ReactNode => {
    const ids = subtreeOf(listed, category.id)
    const ticked = tickedOf(ids, draft)
    const children = filterChildren(listed, category.id)
    const visible = children.filter((child) => !searching || shown.has(child.id))
    const open = searching || expanded.includes(category.id)
    const whole = children.filter((child) => tickedOf(subtreeOf(listed, child.id), draft) === 'all').length
    const total = totalOf(category.id)
    const top = depth === 0
    return (
      <div
        key={category.id}
        style={top ? accentOf(category.id) : undefined}
        className={cn(top && 'border-b')}
      >
        <div className="flex items-center gap-1 pr-2">
          <label
            style={{ paddingInlineStart: `${1 + depth * 1.75}rem` }}
            className={cn(
              'flex min-w-0 flex-1 cursor-pointer items-center gap-3 hover:bg-muted/50',
              top ? 'min-h-14' : 'min-h-11',
            )}
          >
            <TriCheckbox
              ticked={ticked}
              onChange={(on) => setDraft((ids) => retick(listed, ids, category.id, on))}
            />
            <span className={cn('flex min-w-0 flex-1 items-center gap-3', ticked === 'none' && 'opacity-60')}>
              <EntityIcon entity={category} className={top ? 'size-9' : 'size-7'} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={cn('truncate text-sm', top && 'font-bold')}>{name(category)}</span>
                {ticked === 'some' && children.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {t('filters.subcategoriesOf', { count: whole, total: children.length })}
                  </span>
                )}
              </span>
              {total && (
                <span
                  className={cn('shrink-0 text-sm tabular-nums', top ? 'font-bold' : 'text-muted-foreground')}
                >
                  {total}
                </span>
              )}
            </span>
          </label>
          {children.length > 0 && !searching ? (
            <Button
              size="icon"
              variant="ghost"
              aria-expanded={open}
              aria-label={t('filters.subcategories', { name: category.name })}
              onClick={() =>
                setExpanded((ids) => (open ? ids.filter((id) => id !== category.id) : [...ids, category.id]))
              }
            >
              <ChevronDown className={cn('size-4', open && 'rotate-180')} aria-hidden />
            </Button>
          ) : (
            <span aria-hidden className="size-8 shrink-0" />
          )}
        </div>
        {open && visible.length > 0 && (
          <div className={cn(top && 'pb-2')}>{visible.map((child) => node(child, depth + 1))}</div>
        )}
      </div>
    )
  }

  const tops = root ? filterChildren(listed, root.id).filter((each) => !searching || shown.has(each.id)) : []
  const rootTotal = totals?.find((row) => !row.parentId)
  const rootFigure = rootTotal && figureOf(rootTotal.total)

  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
        <div className="relative min-w-40 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('filters.searchCategories')}
            aria-label={t('filters.searchCategories')}
            className="h-10 rounded-xl pl-9"
          />
        </div>
        <div
          role="group"
          aria-label={t('filters.categoryKind')}
          className="flex gap-1 rounded-xl bg-muted p-1"
        >
          {KINDS.map((each) => (
            <Button
              key={each}
              size="sm"
              variant="ghost"
              aria-pressed={each === kind}
              onClick={() => setKind(each)}
              className={cn(each === kind && 'bg-card font-bold shadow-sm hover:bg-card')}
            >
              {t(`filters.${each}`)}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex max-h-[55dvh] min-h-0 flex-col overflow-x-hidden overflow-y-auto [scrollbar-width:thin]">
        {!searching && (
          <label className="flex min-h-14 cursor-pointer items-center gap-3 border-b pr-12 pl-4">
            <TriCheckbox
              ticked={tickedOf(branch, draft)}
              onChange={(on) =>
                setDraft((ids) =>
                  on ? [...new Set([...ids, ...branch])] : ids.filter((id) => !branch.includes(id)),
                )
              }
            />
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-control bg-muted text-muted-foreground"
            >
              <LayoutGrid className="size-4" />
            </span>
            <span className="flex-1 text-sm font-bold">{t(`filters.every${kind}`)}</span>
            {rootFigure !== undefined && (
              <span className="text-sm text-muted-foreground tabular-nums">
                {formatMoney(rootFigure, currency)}
              </span>
            )}
          </label>
        )}
        {tops.map((category) => node(category, 0))}
        {searching && tops.length === 0 && (
          <p className="px-4 py-6 text-sm text-muted-foreground">{t('filters.noCategoryMatches')}</p>
        )}
        {hasArchived && (
          <Button
            size="sm"
            variant="ghost"
            className="mx-2 my-1 self-start text-muted-foreground"
            onClick={toggleArchived}
          >
            {t(withArchived ? 'filters.hideArchived' : 'filters.showArchived')}
          </Button>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t px-4 py-3">
        <span className="flex-1 text-xs font-bold">
          {t('filters.categoriesSelected', { count: selected })}
        </span>
        <Button
          variant="secondary"
          onClick={() => {
            setDraft(everything(listed))
            setQuery('')
          }}
        >
          {t('filters.reset')}
        </Button>
        {/* Nothing ticked would filter to nothing: pick at least one */}
        <Button
          disabled={draft.length === 0}
          onClick={() => onApply(pickOfTicks(listed, draft))}
          className="bg-(--ws) font-bold text-white hover:bg-(--ws)/85"
        >
          {t('filters.apply')}
        </Button>
      </div>
    </>
  )
}
