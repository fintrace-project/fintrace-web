import { Plus } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState, type ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import { Pending } from '@/components/panel'
import { Button } from '@/components/ui/button'
import type { Compensation } from '@/components/operation-form'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import type { OperationFeedItem, TransferFeedItem, Workspace } from '@/core/api'
import { isWritable } from '@/core/workspaces'
import { accentOf } from '@/lib/accent'
import { cn } from '@/lib/utils'

// The form brings the calendar and the category search: its own chunk, kept out of the page's, but fetched
// as soon as a page that can open it shows rather than on the first opening. The browser keeps one copy of a
// module, so the preload and `lazy` share the same request.
const loadForm = () => import('@/components/operation-form')
const OperationLoader = lazy(() => loadForm().then((m) => ({ default: m.OperationLoader })))

// After the page has rendered, so it never competes with the first paint
function usePreloadedForm(workspace: Workspace) {
  const writable = isWritable(workspace)
  useEffect(() => {
    if (writable) {
      void loadForm()
    }
  }, [writable])
}

// The page header's button and its form, from md up: a phone has the tab bar's. On an account's page that account
// comes preselected.
export function AddOperationButton({ workspace, accountId }: { workspace: Workspace; accountId?: string }) {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()
  usePreloadedForm(workspace)

  if (!isWritable(workspace)) {
    return null
  }
  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="h-11 rounded-control bg-(--ws) px-4 font-bold text-white hover:bg-(--ws)/85 max-md:hidden"
      >
        <Plus aria-hidden />
        {t('operations.add')}
      </Button>
      <OperationDialog
        workspace={workspace}
        accountId={accountId}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  )
}

// The phone tab bar's round button in its middle, raised above the bar, and its form, which ends above the bar. While
// the form is open the button is its ×, set into the bar so it hides none of the form; a tab closes the form and goes.
export function AddOperationTab({ workspace, accountId }: { workspace: Workspace; accountId?: string }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const { t } = useTranslation()
  usePreloadedForm(workspace)

  return (
    <div className="flex items-start justify-center">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={t(open ? 'common.close' : 'operations.add')}
        aria-expanded={open}
        className={cn(
          'flex items-center justify-center rounded-full bg-(--ws) text-white transition-all active:bg-(--ws)/85',
          open ? 'mt-1 size-11' : '-mt-5 size-14 shadow-lg ring-4 ring-card',
        )}
      >
        <Plus
          className={cn('size-7 transition-transform', open && 'rotate-45')}
          strokeWidth={2.5}
          aria-hidden
        />
      </button>
      <OperationDialog
        workspace={workspace}
        accountId={accountId}
        open={open}
        onClose={() => setOpen(false)}
        aboveTabBar
        // The × closes by its own click; letting the dialog close on its press would have that click reopen it
        onInteractOutside={(event) => {
          if (button.current?.contains(event.target as Node)) event.preventDefault()
        }}
      />
    </div>
  )
}

// The form in its dialog: adding, editing `operation`, or adding a new one made from `template`. One per page,
// opened by whoever holds `open`.
export function OperationDialog({
  workspace,
  accountId,
  operation,
  template,
  transfer,
  transferTemplate,
  compensation,
  open,
  onClose,
  aboveTabBar,
  onInteractOutside,
}: {
  workspace: Workspace
  accountId?: string
  operation?: OperationFeedItem
  template?: OperationFeedItem
  transfer?: TransferFeedItem
  transferTemplate?: TransferFeedItem
  compensation?: Compensation
  open: boolean
  onClose: () => void
  // On a phone the form ends where the tab bar begins, leaving the bar in view
  aboveTabBar?: boolean
  onInteractOutside?: ComponentProps<typeof DialogContent>['onInteractOutside']
}) {
  const { t } = useTranslation()
  usePreloadedForm(workspace)
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* The amount field focuses itself when it mounts, which may be after the form's chunk arrives. No
          description: the title says it all, and on a NEW workspace the page's banner already says this
          closes import. */}
      {/* The dialog is portalled out of the shell that sets the workspace's colour, so it sets its own. Its
          own close button is left out: the form draws a round one beside the kind switch. */}
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={onInteractOutside}
        style={accentOf(workspace.id)}
        // Full screen on a phone, the form's button pinned at the bottom; from md up, the centred dialog. On the
        // workspace's tint with white controls, as the pages are, and a thin scrollbar in its colour. No bottom
        // padding: the pinned strip holds it, so nothing scrolls past beneath the button.
        className={cn(
          'top-0 right-0 bottom-0 left-0 flex bg-(--ws-soft) max-h-none max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none pb-0 [scrollbar-color:color-mix(in_srgb,var(--ws)_35%,transparent)_transparent] [scrollbar-width:thin] sm:max-w-none md:top-1/2 md:right-auto md:bottom-auto md:left-1/2 md:max-h-[calc(100dvh-2rem)] md:max-w-sm md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl',
          // The bar's height: its top border, top padding, a tab's 3.25rem and its bottom padding
          aboveTabBar && 'max-md:bottom-[calc(1px+0.5rem+3.25rem+max(0.5rem,env(safe-area-inset-bottom)))]',
        )}
      >
        <Suspense fallback={<Pending>{t('common.loading')}</Pending>}>
          <OperationLoader
            workspace={workspace}
            accountId={accountId}
            operation={operation}
            template={template}
            transfer={transfer}
            transferTemplate={transferTemplate}
            compensation={compensation}
            onDone={onClose}
          />
        </Suspense>
      </DialogContent>
    </Dialog>
  )
}
