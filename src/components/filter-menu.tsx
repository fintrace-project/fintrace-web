import { ChevronsUpDown } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityIcon } from '@/components/entity-icon'
import { Pending } from '@/components/panel'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { Account, Category } from '@/core/api'
import { topLevelCategories } from '@/core/categories'
import { COARSE, useMediaQuery } from '@/hooks/use-media-query'
import { accentOf } from '@/lib/accent'
import { cn } from '@/lib/utils'

// A filter's pill, the full width on a phone
const trigger =
  'flex min-h-11 items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1.5 text-left text-sm font-bold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 sm:self-auto'

// A trigger shows this many icons, then "+N"
const STACK = 5

// The accounts, each ticked in its own colour; the ticks are a draft until Apply, and closing drops them. The
// archived ones are listed on request, and already when one is picked. Every account listed ticked is the empty
// pick, every account again.
export function AccountsPicker({
  workspaceId,
  accounts,
  picked,
  onPick,
}: {
  workspaceId: string
  accounts: Account[] | undefined
  picked: string[]
  onPick: (ids: string[]) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>([])
  const [withArchived, setWithArchived] = useState(false)
  const all = accounts ?? []
  const isArchived = (id: string) => all.some((account) => account.id === id && account.archived)
  const hasArchived = all.some((account) => account.archived)
  const listed = withArchived ? all : all.filter((account) => !account.archived)
  const chosen =
    picked.length === 0
      ? all.filter((account) => !account.archived)
      : all.filter((account) => picked.includes(account.id))
  const name = (account: Account) =>
    account.archived ? t('charts.archivedAccount', { name: account.name }) : account.name
  const toggle = (id: string, on: boolean) =>
    setDraft((ids) => (on ? [...ids, id] : ids.filter((other) => other !== id)))
  const apply = () => {
    onPick(listed.every((account) => draft.includes(account.id)) ? [] : draft)
    setOpen(false)
  }
  // Hidden again, the archived ones leave the draft: nothing is applied that cannot be seen
  const toggleArchived = () => {
    if (withArchived) setDraft((ids) => ids.filter((id) => !isArchived(id)))
    setWithArchived(!withArchived)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // The draft starts from what is applied, every account spelled out so each can be unticked
        if (next) {
          const shown = picked.some(isArchived)
          setWithArchived(shown)
          setDraft(
            picked.length === 0
              ? all.filter((account) => shown || !account.archived).map((account) => account.id)
              : picked.filter((id) => all.some((account) => account.id === id)),
          )
        }
        setOpen(next)
      }}
    >
      <PopoverTrigger aria-label={t('filters.accounts')} className={trigger}>
        <span className="flex shrink-0 -space-x-2">
          {chosen.slice(0, STACK).map((account) => (
            <EntityIcon key={account.id} entity={account} className="size-7 rounded-full ring-2 ring-card" />
          ))}
          {chosen.length > STACK && (
            <span
              aria-hidden
              className="flex size-7 items-center justify-center rounded-full bg-muted text-xs font-bold ring-2 ring-card"
            >
              +{chosen.length - STACK}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1 truncate">
          {picked.length === 0
            ? t('filters.allAccounts')
            : chosen.length === 1
              ? name(chosen[0]!)
              : t('filters.accountsPicked', { count: chosen.length })}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      {/* Portalled out of the page, so it sets the workspace's colour itself */}
      <PopoverContent align="start" style={accentOf(workspaceId)} className="w-80 gap-0 rounded-2xl p-0">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <span className="flex-1 text-xs font-semibold text-muted-foreground">
            {t('filters.selected', { count: draft.length, total: listed.length })}
          </span>
          <Button size="sm" variant="secondary" onClick={() => setDraft(listed.map((account) => account.id))}>
            {t('filters.all')}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setDraft([])}>
            {t('filters.none')}
          </Button>
        </div>
        <ul className="flex max-h-[50dvh] flex-col overflow-y-auto py-1">
          {listed.map((account) => {
            const on = draft.includes(account.id)
            return (
              <li key={account.id}>
                <label
                  style={accentOf(account.id)}
                  className="flex min-h-12 cursor-pointer items-center gap-3 px-4 hover:bg-muted/50"
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(event) => toggle(account.id, event.target.checked)}
                    className="size-5 shrink-0 accent-(--ws)"
                  />
                  <span className={cn('flex min-w-0 flex-1 items-center gap-3', !on && 'opacity-50')}>
                    <EntityIcon entity={account} className="size-8" />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{name(account)}</span>
                    <span className="text-xs font-bold text-muted-foreground">{account.currency}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
        <div className="flex items-center gap-2 border-t px-4 py-3">
          <span className="flex-1">
            {hasArchived && (
              <Button
                size="sm"
                variant="ghost"
                className="-ml-2.5 text-muted-foreground"
                onClick={toggleArchived}
              >
                {t(withArchived ? 'filters.hideArchived' : 'filters.showArchived')}
              </Button>
            )}
          </span>
          {/* Nothing ticked would filter to nothing: pick at least one */}
          <Button
            disabled={draft.length === 0}
            onClick={apply}
            className="bg-(--ws) font-bold text-white hover:bg-(--ws)/85"
          >
            {t('filters.apply')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

// Loaded on first opening: the tree and its totals would otherwise weigh on every page with a feed
const CategoriesPickerPanel = lazy(() => import('@/components/categories-picker-panel'))

// Every category, or those ticked, each with everything under it: the trigger names what is applied, the popover
// holds the draft
export function CategoriesPicker({
  workspaceId,
  categories,
  picked,
  onPick,
}: {
  workspaceId: string
  categories: Category[] | undefined
  picked: string[]
  onPick: (ids: string[]) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const coarse = useMediaQuery(COARSE)
  const all = categories ?? []
  const chosen = all.filter((category) => picked.includes(category.id))
  // With none picked, every top-level category, the most recently used first, as the accounts show every account
  const icons = chosen.length
    ? chosen
    : [...topLevelCategories(all, 'EXPENSE'), ...topLevelCategories(all, 'INCOME')]
  const name = (category: Category) =>
    category.archived ? t('filters.archivedCategory', { name: category.name }) : category.name

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={t('filters.categories')} className={trigger}>
        <span className="flex shrink-0 -space-x-2">
          {icons.slice(0, STACK).map((category) => (
            <EntityIcon
              key={category.id}
              entity={category}
              className="size-7 rounded-full ring-2 ring-card"
            />
          ))}
          {icons.length > STACK && (
            <span
              aria-hidden
              className="flex size-7 items-center justify-center rounded-full bg-muted text-xs font-bold ring-2 ring-card"
            >
              +{icons.length - STACK}
            </span>
          )}
        </span>
        <span className={cn('min-w-0 flex-1 truncate', icons.length === 0 && 'pl-1.5')}>
          {chosen.length === 0
            ? t('filters.allCategories')
            : chosen.length === 1
              ? name(chosen[0]!)
              : t('filters.categoriesPicked', { count: chosen.length })}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      {/* Portalled out of the page, so it sets the workspace's colour itself */}
      <PopoverContent
        align="start"
        style={accentOf(workspaceId)}
        // Radix focuses the search on opening; on a touch screen that would bring up the keyboard unasked
        onOpenAutoFocus={(event) => coarse && event.preventDefault()}
        // Within the room the keyboard leaves once its search is tapped, the list giving way first
        className="max-h-(--radix-popover-content-available-height) w-[24rem] max-w-[calc(100vw-1rem)] gap-0 rounded-2xl p-0"
      >
        <Suspense fallback={<Pending>{t('common.loading')}</Pending>}>
          {categories && (
            <CategoriesPickerPanel
              workspaceId={workspaceId}
              categories={categories}
              picked={picked}
              onApply={(ids) => {
                onPick(ids)
                setOpen(false)
              }}
            />
          )}
        </Suspense>
      </PopoverContent>
    </Popover>
  )
}
