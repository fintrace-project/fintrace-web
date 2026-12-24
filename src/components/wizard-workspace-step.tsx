import { FileUp, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { CurrencySelect } from '@/components/currency-select'
import { Field } from '@/components/field'
import { Input } from '@/components/ui/input'
import { fieldError } from '@/core/api'
import { withCurrency, type Draft } from '@/core/workspace-draft'
import { cn } from '@/lib/utils'

type Start = Draft['start']

export function WizardWorkspaceStep({
  draft,
  error,
  refused,
  onChange,
}: {
  draft: Draft
  error: Error | null
  // The name refused here, before anything was sent
  refused: string | null
  onChange: (draft: Draft) => void
}) {
  const { t } = useTranslation()
  const setStart = (start: Start) => onChange({ ...draft, start })
  const nameError = refused ?? fieldError(error, 'workspaceName')

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,20rem)_auto]">
        <Field id="new-workspace-name" label={t('common.name')} error={nameError}>
          <Input
            id="new-workspace-name"
            aria-invalid={!!nameError}
            value={draft.name}
            onChange={(event) => onChange({ ...draft, name: event.target.value })}
            required
            placeholder={t('workspaceNew.namePlaceholder')}
            autoFocus
            // The suggested name goes with the first keystroke
            onFocus={(event) => event.target.select()}
            className="h-11 bg-card"
          />
        </Field>
        <Field
          id="new-workspace-currency"
          label={t('common.defaultCurrency')}
          error={fieldError(error, 'defaultCurrency')}
        >
          <CurrencySelect
            id="new-workspace-currency"
            value={draft.currency}
            onChange={(currency) => onChange(withCurrency(draft, currency))}
          />
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-caption text-muted-foreground">{t('workspaceNew.howToStart')}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <StartOption
            value="empty"
            current={draft.start}
            onChange={setStart}
            icon={<Sparkles />}
            title={t('workspaceNew.empty.title')}
          >
            {t('workspaceNew.empty.text')}
          </StartOption>
          <StartOption
            value="import"
            current={draft.start}
            onChange={setStart}
            icon={<FileUp />}
            title={t('workspaceNew.import.title')}
          >
            {t('workspaceNew.import.text')}
          </StartOption>
        </div>
      </fieldset>
    </div>
  )
}

function StartOption({
  value,
  current,
  onChange,
  icon,
  title,
  children,
}: {
  value: Start
  current: Start
  onChange: (value: Start) => void
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  const checked = value === current
  return (
    <label
      className={cn(
        'flex cursor-pointer gap-3 rounded-xl border bg-card p-4 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 [&_svg]:size-5 [&_svg]:shrink-0',
        checked && 'border-foreground',
      )}
    >
      <input
        type="radio"
        name="start"
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      <span className={cn('mt-0.5 text-muted-foreground', checked && 'text-foreground')}>{icon}</span>
      <span className="flex flex-col gap-1">
        <span className="text-sm font-bold">{title}</span>
        <span className="text-caption text-muted-foreground">{children}</span>
      </span>
    </label>
  )
}
