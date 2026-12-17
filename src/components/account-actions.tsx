import { Archive, ArchiveRestore, EllipsisVertical, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AccountForm } from '@/components/account-form'
import { Problem } from '@/components/problem'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Account } from '@/core/api'
import { useReviseAccount, useSetAccountArchived } from '@/hooks/use-account-mutations'

// An active account's menu. Archiving is reversible, so it takes one click and no confirmation; the
// archived list below is its undo
export function AccountMenu({ account }: { account: Account }) {
  const [editing, setEditing] = useState(false)
  const setArchived = useSetAccountArchived(account)
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            disabled={setArchived.isPending}
            aria-label={t('accounts.actions', { name: account.name })}
            className="size-11 rounded-full bg-card md:size-8"
          >
            <EllipsisVertical aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onSelect={() => setEditing(true)} className="min-h-11 gap-2.5 px-2 md:min-h-9">
            <Pencil aria-hidden />
            {t('accounts.edit.action')}
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setArchived.mutate(true)}
            className="min-h-11 gap-2.5 px-2 md:min-h-9"
          >
            <Archive aria-hidden />
            {t('accounts.archive')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Beside the menu, not inside it: the menu's content unmounts as soon as an item is chosen */}
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <EditForm account={account} onEdited={() => setEditing(false)} />
        </DialogContent>
      </Dialog>
      {setArchived.error && <Problem error={setArchived.error} />}
    </div>
  )
}

function EditForm({ account, onEdited }: { account: Account; onEdited: () => void }) {
  const revise = useReviseAccount(account)
  const { t } = useTranslation()

  return (
    <AccountForm
      title={t('accounts.edit.title', { name: account.name })}
      initial={{
        name: account.name,
        icon: account.icon ?? null,
        currency: account.currency,
        initialBalance: '',
      }}
      colorId={account.id}
      editable="nameAndIcon"
      error={revise.error}
      pending={revise.isPending}
      submitLabel={t(revise.isPending ? 'common.saving' : 'common.save')}
      onSubmit={({ name, icon }) => revise.mutate({ name, icon }, { onSuccess: onEdited })}
    />
  )
}

export function RestoreButton({ account }: { account: Account }) {
  const setArchived = useSetAccountArchived(account)
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-1">
      <Button
        variant="outline"
        disabled={setArchived.isPending}
        onClick={() => setArchived.mutate(false)}
        className="h-11 w-fit rounded-control px-4 font-semibold md:h-9"
      >
        <ArchiveRestore aria-hidden />
        {t(setArchived.isPending ? 'accounts.restoring' : 'accounts.restore')}
      </Button>
      {setArchived.error && <Problem error={setArchived.error} />}
    </div>
  )
}
