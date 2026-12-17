import { Plus, X } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CurrencySelect } from '@/components/currency-select'
import { Field } from '@/components/field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toDecimal } from '@/core/decimal'
import { formatMoney } from '@/core/format'
import { NAME_MAX, nameProblem, type DraftAccount } from '@/core/workspace-draft'

// The account form's pattern, checked by hand: the wizard page may be a form itself, and forms do not nest
const BALANCE_PATTERN = /^-?\d+([.,]\d+)?$/

interface Fields {
  name: string
  currency: string
  initialBalance: string
  // Problems are shown only once Add has been pressed, not while typing
  refused: boolean
}

export function WizardAccountsStep({
  accounts,
  defaultCurrency,
  onChange,
}: {
  accounts: DraftAccount[]
  defaultCurrency: string
  onChange: (accounts: DraftAccount[]) => void
}) {
  const [fields, setFields] = useState<Fields | null>(null)
  const { t } = useTranslation()

  const open = () => setFields({ name: '', currency: defaultCurrency, initialBalance: '', refused: false })

  const balanceProblem = (typed: string) => typed.trim() !== '' && !BALANCE_PATTERN.test(typed.trim())

  const confirm = () => {
    if (!fields) {
      return
    }
    if (nameProblem(fields.name.trim()) !== null || balanceProblem(fields.initialBalance)) {
      setFields({ ...fields, refused: true })
      return
    }
    onChange([
      ...accounts,
      {
        key: crypto.randomUUID(),
        name: fields.name.trim(),
        icon: null,
        currency: fields.currency,
        initialBalance: fields.initialBalance.trim(),
        followsCurrency: false,
      },
    ])
    setFields(null)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      confirm()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setFields(null)
    }
  }

  const problem = fields?.refused ? nameProblem(fields.name.trim()) : null
  const badBalance = !!fields?.refused && balanceProblem(fields.initialBalance)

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
                className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-3"
              >
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-row font-semibold">{account.name}</span>
                  <span className="text-xs text-muted-foreground">{account.currency}</span>
                </div>
                <span className="shrink-0 text-sm tabular-nums">
                  {balance === null ? (
                    <span className="text-muted-foreground">{t('workspaceNew.accounts.noBalance')}</span>
                  ) : (
                    formatMoney(balance, account.currency)
                  )}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('workspaceNew.accounts.remove', { name: account.name })}
                  disabled={fields !== null}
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
      {fields ? (
        <div className="flex flex-col gap-4 rounded-2xl border bg-card p-3">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Field
              id="wizard-account-name"
              label={t('common.name')}
              error={problem ? t(`workspaceNew.nameProblem.${problem}`) : undefined}
            >
              <Input
                id="wizard-account-name"
                aria-invalid={problem !== null}
                value={fields.name}
                onChange={(event) => setFields({ ...fields, name: event.target.value, refused: false })}
                onKeyDown={onKeyDown}
                placeholder={t('accounts.create.namePlaceholder')}
                maxLength={NAME_MAX}
                autoFocus
                className="h-11"
              />
            </Field>
            <Field id="wizard-account-currency" label={t('accounts.create.currency')}>
              <CurrencySelect
                id="wizard-account-currency"
                value={fields.currency}
                onChange={(currency) => setFields({ ...fields, currency })}
              />
            </Field>
          </div>
          <Field
            id="wizard-account-balance"
            label={t('accounts.create.initialBalance')}
            error={badBalance ? t('workspaceNew.accounts.balanceProblem') : undefined}
          >
            {/* No decimal inputMode: a phone's decimal pad has no minus, and a debt is negative */}
            <Input
              id="wizard-account-balance"
              aria-invalid={badBalance}
              value={fields.initialBalance}
              onChange={(event) =>
                setFields({ ...fields, initialBalance: event.target.value, refused: false })
              }
              onKeyDown={onKeyDown}
              autoComplete="off"
              placeholder="0.00"
              aria-describedby="wizard-account-balance-hint"
              className="h-11 tabular-nums sm:max-w-48"
            />
            <span id="wizard-account-balance-hint" className="text-xs text-muted-foreground">
              {t('accounts.create.initialBalanceHint')}
            </span>
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFields(null)} className="h-11">
              {t('common.cancel')}
            </Button>
            <Button type="button" onClick={confirm} className="h-11 font-bold">
              {t('workspaceNew.accounts.confirm')}
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Plus className="size-4" aria-hidden />
          {t('workspaceNew.accounts.add')}
        </button>
      )}
    </div>
  )
}
