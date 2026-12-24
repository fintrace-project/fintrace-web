import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AccountForm, type AccountValues } from '@/components/account-form'
import { EntityIcon } from '@/components/entity-icon'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { toDecimal } from '@/core/decimal'
import { formatMoney } from '@/core/format'
import { nameProblem } from '@/core/names'
import { editAccount, type DraftAccount } from '@/core/workspace-draft'

// Which account the dialog is open for: a new one, or a drafted one
type Editing = { kind: 'add' } | { kind: 'edit'; account: DraftAccount }

const valuesOf = ({ name, icon, currency, initialBalance }: DraftAccount): AccountValues => ({
  name,
  icon,
  currency,
  initialBalance,
})

export function WizardAccountsStep({
  accounts,
  defaultCurrency,
  onChange,
}: {
  accounts: DraftAccount[]
  defaultCurrency: string
  onChange: (accounts: DraftAccount[]) => void
}) {
  const [editing, setEditing] = useState<Editing | null>(null)
  const { t } = useTranslation()

  const checkName = (name: string) => {
    const problem = nameProblem(name)
    return problem && t(`workspaceNew.nameProblem.${problem}`)
  }

  const save = (values: AccountValues) => {
    if (editing?.kind === 'edit') {
      onChange(editAccount(accounts, editing.account.key, values))
    } else {
      onChange([...accounts, { ...values, key: crypto.randomUUID(), followsCurrency: false }])
    }
    setEditing(null)
  }

  return (
    <div className="flex flex-col gap-5">
      <h3 className="text-caption font-bold tracking-wide text-muted-foreground uppercase">
        {t('workspaceNew.accounts.caption')}
      </h3>
      {accounts.length > 0 && (
        <ul className="flex flex-col gap-2">
          {accounts.map((account) => {
            const balance = toDecimal(account.initialBalance)
            return (
              <li
                key={account.key}
                className="flex min-h-14 items-center gap-1 rounded-2xl border bg-card pr-1 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <button
                  type="button"
                  aria-label={t('accounts.edit.title', { name: account.name })}
                  onClick={() => setEditing({ kind: 'edit', account })}
                  className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-2xl pl-3 text-left outline-none"
                >
                  <EntityIcon entity={{ id: account.key, name: account.name, icon: account.icon }} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-row font-semibold">{account.name}</span>
                    <span className="text-xs text-muted-foreground">{account.currency}</span>
                  </span>
                  <span className="shrink-0 text-sm tabular-nums">
                    {balance === null ? (
                      <span className="text-muted-foreground">{t('workspaceNew.accounts.noBalance')}</span>
                    ) : (
                      formatMoney(balance, account.currency)
                    )}
                  </span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('workspaceNew.accounts.remove', { name: account.name })}
                  onClick={() => onChange(accounts.filter(({ key }) => key !== account.key))}
                  className="size-11 text-muted-foreground"
                >
                  <X />
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      <button
        type="button"
        onClick={() => setEditing({ kind: 'add' })}
        className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Plus className="size-4" aria-hidden />
        {t('workspaceNew.accounts.add')}
      </button>
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          {editing?.kind === 'edit' && (
            <AccountForm
              title={t('accounts.edit.title', { name: editing.account.name })}
              initial={valuesOf(editing.account)}
              colorId={editing.account.key}
              editable="all"
              error={null}
              pending={false}
              submitLabel={t('common.save')}
              checkName={checkName}
              onSubmit={save}
            />
          )}
          {editing?.kind === 'add' && (
            <AccountForm
              title={t('accounts.create.title')}
              initial={{ name: '', icon: null, currency: defaultCurrency, initialBalance: '' }}
              colorId="wizard-new-account"
              editable="all"
              error={null}
              pending={false}
              submitLabel={t('workspaceNew.accounts.confirm')}
              checkName={checkName}
              onSubmit={save}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
