import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { CurrencySelect } from '@/components/currency-select'
import { Field } from '@/components/field'
import { IconField } from '@/components/icon-field'
import { Problem } from '@/components/problem'
import { Button } from '@/components/ui/button'
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { fieldError, hasFieldErrors } from '@/core/api'
import { nameMessage } from '@/core/names'

export interface AccountValues {
  name: string
  icon: string | null
  currency: string
  initialBalance: string
}

// An account's form inside a dialog, against Core or against the wizard's draft. Mounted only while its dialog is
// open, so every opening starts from `initial`. Once created, an account's currency and opening balance are Core's
// history, so editing one offers its name and icon alone.
export function AccountForm({
  title,
  description,
  initial,
  colorId,
  editable,
  error,
  pending,
  submitLabel,
  checkName,
  onSubmit,
}: {
  title: string
  description?: string
  initial: AccountValues
  // Whose colour the icon is shown in
  colorId: string
  editable: 'all' | 'nameAndIcon'
  error: Error | null
  pending: boolean
  submitLabel: string
  checkName?: (name: string) => string | null
  onSubmit: (values: AccountValues) => void
}) {
  const [values, setValues] = useState(initial)
  // Shown once a submit has been refused, not while typing
  const [refused, setRefused] = useState<string | null>(null)
  const { t } = useTranslation()
  const trimmed = { ...values, name: values.name.trim(), initialBalance: values.initialBalance.trim() }
  const nameError = refused ?? fieldError(error, 'name')
  const balanceError = fieldError(error, 'initialBalance')
  const unchanged =
    trimmed.name === initial.name &&
    trimmed.icon === initial.icon &&
    trimmed.currency === initial.currency &&
    trimmed.initialBalance === initial.initialBalance

  const submit = (event: FormEvent) => {
    event.preventDefault()
    // Portalled, but React bubbles a submit up its own tree: inside the wizard it would submit the page too
    event.stopPropagation()
    const problem = (checkName ?? nameMessage)(trimmed.name)
    setRefused(problem)
    if (problem === null) {
      onSubmit(trimmed)
    }
  }

  return (
    <IconField
      name={trimmed.name}
      colorId={colorId}
      icon={values.icon}
      onPick={(icon) => setValues({ ...values, icon })}
    >
      {(iconButton) => (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Field id="account-name" label={t('common.name')} error={nameError}>
              <div className="flex gap-3">
                {iconButton}
                <Input
                  id="account-name"
                  aria-invalid={!!nameError}
                  value={values.name}
                  onChange={(event) => {
                    setValues({ ...values, name: event.target.value })
                    setRefused(null)
                  }}
                  placeholder={t('accounts.create.namePlaceholder')}
                  required
                  className="h-11"
                />
              </div>
            </Field>
            {editable === 'all' && (
              <Field
                id="account-currency"
                label={t('accounts.create.currency')}
                error={fieldError(error, 'currency')}
              >
                <CurrencySelect
                  id="account-currency"
                  value={values.currency}
                  onChange={(currency) => setValues({ ...values, currency })}
                />
              </Field>
            )}
          </div>
          {editable === 'all' && (
            <Field
              id="account-initial-balance"
              label={t('accounts.create.initialBalance')}
              error={balanceError}
            >
              {/* No decimal inputMode: a phone's decimal pad has no minus, and a card's balance can be negative */}
              <Input
                id="account-initial-balance"
                aria-invalid={!!balanceError}
                value={values.initialBalance}
                onChange={(event) => setValues({ ...values, initialBalance: event.target.value })}
                pattern="-?\d+([.,]\d+)?"
                autoComplete="off"
                placeholder="0.00"
                aria-describedby="account-initial-balance-hint"
                className="h-11 tabular-nums sm:max-w-48"
              />
              <span id="account-initial-balance-hint" className="text-xs text-muted-foreground">
                {t('accounts.create.initialBalanceHint')}
              </span>
            </Field>
          )}
          {error && !hasFieldErrors(error) && <Problem error={error} />}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-11 md:h-9">
                {t('common.cancel')}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={!trimmed.name || unchanged || pending}
              className="h-11 font-bold md:h-9"
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      )}
    </IconField>
  )
}
