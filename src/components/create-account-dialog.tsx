import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AccountForm } from '@/components/account-form'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import type { Workspace } from '@/core/api'
import { toDecimal } from '@/core/decimal'
import { useCreateAccount } from '@/hooks/use-account-mutations'

// The dashed tile closing the accounts grid, opening the form
export function CreateAccountDialog({ workspace }: { workspace: Workspace }) {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-muted-foreground/30 text-muted-foreground outline-none hover:border-(--ws)/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
        <Plus className="size-6" aria-hidden />
        <span className="text-row font-semibold">{t('accounts.add')}</span>
      </DialogTrigger>
      <DialogContent>
        <CreateAccountForm workspace={workspace} onCreated={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}

function CreateAccountForm({ workspace, onCreated }: { workspace: Workspace; onCreated: () => void }) {
  const create = useCreateAccount(workspace.id)
  const { t } = useTranslation()

  return (
    <AccountForm
      title={t('accounts.create.title')}
      description={t(workspace.status === 'NEW' ? 'accounts.create.closesImport' : 'accounts.create.text')}
      initial={{ name: '', icon: null, currency: workspace.defaultCurrency, initialBalance: '' }}
      // No id until Core makes one: the workspace's colour stands in
      colorId={workspace.id}
      editable="all"
      error={create.error}
      pending={create.isPending}
      submitLabel={t(create.isPending ? 'accounts.create.creating' : 'accounts.create.action')}
      onSubmit={({ initialBalance, ...values }) =>
        create.mutate({ ...values, initialBalance: toDecimal(initialBalance) }, { onSuccess: onCreated })
      }
    />
  )
}
