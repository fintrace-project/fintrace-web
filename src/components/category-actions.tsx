import {
  Archive,
  ArchiveRestore,
  ChevronRight,
  EllipsisVertical,
  FolderInput,
  ListTree,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ChildBadge, FoundGroups } from '@/components/category-grid'
import { EntityIcon } from '@/components/entity-icon'
import { CardHeader, EntityTile, TileGroup, TileName, tileClass, type Ring } from '@/components/entity-tile'
import { Field } from '@/components/field'
import { Problem } from '@/components/problem'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { fieldError, hasFieldErrors, type Category, type CategoryKind } from '@/core/api'
import {
  categoryPath,
  childrenOf,
  lineage,
  moveTargets,
  restorableCategories,
  searchCategories,
} from '@/core/categories'
import type { CategoryEditor } from '@/hooks/use-category-editor'
import { useRestoreCategory } from '@/hooks/use-category-mutations'
import { cn } from '@/lib/utils'

const IconPicker = lazy(() => import('@/components/icon-picker'))

// An editor's action from a dialog: pending while it runs, its error kept to show, `then` once it is done
function useSettle() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const settle = async <T,>(action: () => Promise<T>, then: (result: T) => void) => {
    setPending(true)
    setError(null)
    try {
      then(await action())
    } catch (failure) {
      setError(failure instanceof Error ? failure : new Error(String(failure)))
    } finally {
      setPending(false)
    }
  }
  return { pending, error, settle }
}

// The dashed tile opening a group, so a long list needs no scrolling to add to it; in the operation form's grid
// it is `compact`, and the form picks what it created
export function AddCategoryTile({
  editor,
  parent,
  compact,
  onCreated,
}: {
  editor: CategoryEditor
  parent: Category
  compact?: boolean
  onCreated?: (created: Category) => void
}) {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={tileClass}>
        <span className="flex size-14 items-center justify-center rounded-full border-[1.5px] border-dashed border-muted-foreground/30 text-muted-foreground">
          <Plus className="size-5" aria-hidden />
        </span>
        <TileName large={!compact}>
          {t(parent.parentId ? 'categories.addSubcategory' : 'categories.add')}
        </TileName>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <CreateForm
            editor={editor}
            parent={parent}
            onCreated={(created) => {
              setOpen(false)
              onCreated?.(created)
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

type CategoryAction = 'edit' | 'move' | 'archive'

// The dialog is beside the menu, as the menu's content unmounts once an item is chosen. `onGone` follows an
// archive or a removal
export function CategoryMenu({
  editor,
  category,
  categories,
  open,
  onOpenChange,
  onGone,
}: {
  editor: CategoryEditor
  category: Category
  categories: Category[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onGone: () => void
}) {
  const [dialog, setDialog] = useState<CategoryAction | null>(null)
  const { t } = useTranslation()
  const { remove } = editor

  return (
    <>
      <DropdownMenu open={open} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>
          {/* On a phone the long press opens it: unseen, still there for a screen reader, and as big as the tile
              so that the menu opens clear of the finger, which would choose an item on lifting */}
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('categories.actions', { name: category.name })}
            className="absolute top-0 right-0 size-7 rounded-full text-muted-foreground max-md:pointer-events-none max-md:size-full max-md:opacity-0"
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onSelect={() => setDialog('edit')} className="min-h-11 gap-2.5 px-2 md:min-h-9">
            <Pencil aria-hidden />
            {t('categories.edit.action')}
          </DropdownMenuItem>
          {editor.move && (
            <DropdownMenuItem onSelect={() => setDialog('move')} className="min-h-11 gap-2.5 px-2 md:min-h-9">
              <FolderInput aria-hidden />
              {t('categories.move.action')}
            </DropdownMenuItem>
          )}
          {editor.archive && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setDialog('archive')}
              className="min-h-11 gap-2.5 px-2 md:min-h-9"
            >
              <Archive aria-hidden />
              {t('categories.archive.action')}
            </DropdownMenuItem>
          )}
          {remove && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => {
                remove(category)
                onGone()
              }}
              className="min-h-11 gap-2.5 px-2 md:min-h-9"
            >
              <Trash2 aria-hidden />
              {t('categories.remove')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <CategoryActionDialog
        editor={editor}
        category={category}
        categories={categories}
        action={dialog}
        onClose={() => setDialog(null)}
        onArchived={onGone}
      />
    </>
  )
}

function CategoryActionDialog({
  editor,
  category,
  categories,
  action,
  onClose,
  onArchived,
}: {
  editor: CategoryEditor
  category: Category
  categories: Category[]
  action: CategoryAction | null
  onClose: () => void
  onArchived?: () => void
}) {
  const { move, archive } = editor
  return (
    <Dialog open={action !== null} onOpenChange={(open) => !open && onClose()}>
      {/* Never scrolls itself: the move's list takes what height is left and scrolls alone, or a short screen
          gets two scrollbars, one eating into the footer */}
      <DialogContent className="flex flex-col overflow-hidden">
        {action === 'edit' && <EditForm editor={editor} category={category} onEdited={onClose} />}
        {action === 'move' && move && (
          <MoveForm move={move} category={category} categories={categories} onMoved={onClose} />
        )}
        {action === 'archive' && archive && (
          <ArchiveConfirmation
            archive={archive}
            category={category}
            onArchived={() => {
              onClose()
              onArchived?.()
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function CreateForm({
  editor,
  parent,
  onCreated,
}: {
  editor: CategoryEditor
  parent: Category
  onCreated: (created: Category) => void
}) {
  const { pending, error, settle } = useSettle()
  const { t } = useTranslation()

  return (
    <NameForm
      title={
        parent.parentId
          ? t('categories.create.subcategoryTitle', { name: parent.name })
          : t('categories.create.title')
      }
      description={editor.createNote}
      checkName={editor.checkName && ((name) => editor.checkName!(name, { parentId: parent.id }))}
      initial=""
      initialIcon={null}
      colorId={parent.id}
      error={error}
      pending={pending}
      submitLabel={t(pending ? 'categories.create.creating' : 'categories.create.action')}
      onSubmit={(name, icon) => void settle(() => editor.create(parent, name, icon), onCreated)}
    />
  )
}

function EditForm({
  editor,
  category,
  onEdited,
}: {
  editor: CategoryEditor
  category: Category
  onEdited: () => void
}) {
  const { pending, error, settle } = useSettle()
  const { t } = useTranslation()

  return (
    <NameForm
      title={t('categories.edit.title', { name: category.name })}
      initial={category.name}
      initialIcon={category.icon ?? null}
      colorId={category.id}
      error={error}
      pending={pending}
      submitLabel={t(pending ? 'common.saving' : 'common.save')}
      checkName={
        editor.checkName &&
        ((name) => editor.checkName!(name, { parentId: category.parentId!, selfId: category.id }))
      }
      onSubmit={(name, icon) => void settle(() => editor.edit(category, { name, icon }), onEdited)}
    />
  )
}

// Mounted only while its dialog is open, so every opening starts from where the category is now
function MoveForm({
  move,
  category,
  categories,
  onMoved,
}: {
  move: NonNullable<CategoryEditor['move']>
  category: Category
  categories: Category[]
  onMoved: () => void
}) {
  const { pending, error, settle } = useSettle()
  const [parentId, setParentId] = useState(category.parentId!)
  const [search, setSearch] = useState('')
  const { t } = useTranslation()

  // The branch's root first, then everything but the category's own subtree and Others
  const [root, ...below] = moveTargets(categories, category).map((option) => option.category)
  const allowed = new Set(below.map((each) => each.id))
  const allowedChildren = (id: string) => childrenOf(categories, id).filter((each) => allowed.has(each.id))
  const chain = lineage(categories, parentId)
  const onChain = new Set(chain.map((each) => each.id))
  const ringOf = (target: Category): Ring =>
    target.id === parentId ? 'full' : onChain.has(target.id) ? 'soft' : 'none'
  const choose = (target: Category) => {
    setParentId(target.id)
    setSearch('')
  }
  const tile = (target: Category) => (
    <EntityTile
      key={target.id}
      entity={target}
      ring={ringOf(target)}
      badge={<ChildBadge count={allowedChildren(target.id).length} />}
      onClick={() => choose(target)}
    />
  )

  const query = search.trim()
  const everyMatch = searchCategories(categories, category.kind, query)
  const found = {
    top: everyMatch.top.filter((each) => allowed.has(each.id)),
    below: everyMatch.below
      .map((group) => ({ ...group, matches: group.matches.filter((each) => allowed.has(each.id)) }))
      .filter((group) => group.matches.length > 0),
  }
  const levels = chain.filter((each) => allowedChildren(each.id).length > 0)

  // As on the categories page: the chosen tile's levels open straight under its row
  const cells = root
    ? [
        <TopLevelTile key="top" chosen={parentId === root.id} onClick={() => choose(root)} />,
        ...allowedChildren(root.id).map(tile),
      ]
    : []
  const openedAt = cells.findIndex((cell) => cell.key === chain[0]?.id)
  const rowEnd = openedAt < 0 ? cells.length : (Math.floor(openedAt / 4) + 1) * 4

  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' })
  }, [parentId])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void settle(() => move(category, parentId), onMoved)
  }

  return (
    <form onSubmit={submit} className="flex min-h-0 min-w-0 flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t('categories.move.title', { name: category.name })}</DialogTitle>
        <DialogDescription>{t('categories.move.text')}</DialogDescription>
      </DialogHeader>
      {/* The operation form's picker, less the ranking by use: the category's own subtree and Others are no
          place to move it to, and the branch's root is offered as the top level */}
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto">
        <CardHeader
          title={t(`operations.kind.${category.kind}`)}
          search={search}
          onSearch={setSearch}
          label={t('operations.form.searchCategories')}
        />
        <div className="grid grid-cols-4 gap-2 empty:hidden">
          {query ? found.top.map(tile) : cells.slice(0, rowEnd)}
          {!query && levels.length > 0 && (
            <div ref={panel} className="col-span-4 flex flex-col gap-3 rounded-xl bg-muted/50 p-2">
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
                  {allowedChildren(parent.id).map(tile)}
                </TileGroup>
              ))}
            </div>
          )}
          {!query && cells.slice(rowEnd)}
        </div>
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
      </div>
      {error && <Problem error={error} />}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="h-11 md:h-9">
            {t('common.cancel')}
          </Button>
        </DialogClose>
        <Button
          type="submit"
          disabled={parentId === category.parentId || pending}
          className="h-11 font-bold md:h-9"
        >
          {t(pending ? 'common.saving' : 'categories.move.action')}
        </Button>
      </DialogFooter>
    </form>
  )
}

// The branch's root as a choice: no entity of its own to draw, so a tree in a plain circle
function TopLevelTile({ chosen, onClick }: { chosen: boolean; onClick: () => void }) {
  const { t } = useTranslation()
  return (
    <button type="button" aria-pressed={chosen} onClick={onClick} className={tileClass}>
      <span
        className={cn(
          'rounded-full p-0.5 ring-2 ring-transparent transition-shadow',
          chosen && 'ring-(--ws)',
        )}
      >
        <span className="flex size-13 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ListTree aria-hidden className="size-5" />
        </span>
      </span>
      <TileName selected={chosen}>{t('categories.move.topLevel')}</TileName>
    </button>
  )
}

function ArchiveConfirmation({
  archive,
  category,
  onArchived,
}: {
  archive: NonNullable<CategoryEditor['archive']>
  category: Category
  onArchived: () => void
}) {
  const { pending, error, settle } = useSettle()
  const { t } = useTranslation()

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t('categories.archive.title', { name: category.name })}</DialogTitle>
        <DialogDescription>{t('categories.archive.text')}</DialogDescription>
      </DialogHeader>
      {error && <Problem error={error} />}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="h-11 md:h-9">
            {t('common.cancel')}
          </Button>
        </DialogClose>
        <Button
          type="button"
          disabled={pending}
          onClick={() => void settle(() => archive(category), onArchived)}
          className="h-11 bg-destructive text-white hover:bg-destructive/90 md:h-9"
        >
          {t(pending ? 'categories.archive.archiving' : 'categories.archive.action')}
        </Button>
      </DialogFooter>
    </div>
  )
}

// Mounted only while its dialog is open, so every opening starts from `initial`. The picker takes the form's place,
// the form still shown while the picker's chunk loads; the name and the icon live here, so both survive the trip
function NameForm({
  title,
  description,
  initial,
  initialIcon,
  colorId,
  error,
  pending,
  submitLabel,
  checkName,
  onSubmit,
}: {
  title: string
  description?: string
  initial: string
  initialIcon: string | null
  // Whose colour the icon is shown in: the category's own, or its parent's while it is being added
  colorId: string
  error: Error | null
  pending: boolean
  submitLabel: string
  checkName?: (name: string) => string | null
  onSubmit: (name: string, icon: string | null) => void
}) {
  const [name, setName] = useState(initial)
  const [icon, setIcon] = useState(initialIcon)
  const [picking, setPicking] = useState(false)
  // Shown once a submit has been refused, not while typing
  const [refused, setRefused] = useState<string | null>(null)
  const { t } = useTranslation()
  const trimmed = name.trim()
  const nameError = refused ?? fieldError(error, 'name')
  const unchanged = trimmed === initial && icon === initialIcon

  const submit = (event: FormEvent) => {
    event.preventDefault()
    // Portalled, but React bubbles a submit up its own tree: from the operation form it would submit that too
    event.stopPropagation()
    const problem = checkName?.(trimmed) ?? null
    setRefused(problem)
    if (problem === null) {
      onSubmit(trimmed, icon)
    }
  }

  const form = (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>
      <Field id="category-name" label={t('common.name')} error={nameError}>
        <div className="flex gap-3">
          <button
            type="button"
            aria-label={t('iconPicker.open')}
            onClick={() => setPicking(true)}
            className="shrink-0 rounded-control outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <EntityIcon entity={{ id: colorId, name: trimmed, icon }} className="size-11" />
          </button>
          <Input
            id="category-name"
            aria-invalid={!!nameError}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setRefused(null)
            }}
            required
            maxLength={30}
            className="h-11"
          />
        </div>
      </Field>
      {error && !hasFieldErrors(error) && <Problem error={error} />}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" className="h-11 md:h-9">
            {t('common.cancel')}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={!trimmed || unchanged || pending} className="h-11 font-bold md:h-9">
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  )

  if (!picking) {
    return form
  }
  return (
    <Suspense fallback={form}>
      <IconPicker
        name={trimmed}
        colorId={colorId}
        icon={icon}
        onCancel={() => setPicking(false)}
        onSave={(picked) => {
          setIcon(picked)
          setPicking(false)
        }}
      />
    </Suspense>
  )
}

// Folded by default: tidying a list should not keep what was tidied away in sight. Offered only where a restore
// can land, so a subcategory shows up once the one above it is back
export function ArchivedCategories({
  categories,
  kind,
  writable,
}: {
  categories: Category[]
  kind: CategoryKind
  writable: boolean
}) {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()
  const restorable = restorableCategories(categories, kind)
  if (restorable.length === 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-1 border-t pt-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-11 items-center gap-1.5 rounded-control px-1 text-sm font-semibold text-muted-foreground md:h-9"
      >
        <ChevronRight aria-hidden className={cn('size-4 transition-transform', open && 'rotate-90')} />
        {t('categories.archived.toggle', { count: restorable.length })}
      </button>
      {open && (
        <>
          <p className="px-1 text-xs text-muted-foreground">{t('categories.archived.text')}</p>
          <ul className="flex flex-col">
            {restorable.map((category) => (
              <ArchivedRow
                key={category.id}
                category={category}
                categories={categories}
                writable={writable}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

function ArchivedRow({
  category,
  categories,
  writable,
}: {
  category: Category
  categories: Category[]
  writable: boolean
}) {
  const restore = useRestoreCategory(category)
  const { t } = useTranslation()

  return (
    <li className="flex flex-col gap-1 border-t py-1.5 first:border-t-0">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate px-1 text-sm">
          {categoryPath(categories, category.id).join(' › ')}
        </span>
        {writable && (
          <Button
            type="button"
            variant="outline"
            disabled={restore.isPending}
            onClick={() => restore.mutate()}
            aria-label={t('categories.archived.restoreName', { name: category.name })}
            className="h-11 shrink-0 rounded-control px-3 font-semibold md:h-9"
          >
            <ArchiveRestore aria-hidden />
            {t(restore.isPending ? 'categories.archived.restoring' : 'categories.archived.restore')}
          </Button>
        )}
      </div>
      {restore.error && <Problem error={restore.error} />}
    </li>
  )
}
