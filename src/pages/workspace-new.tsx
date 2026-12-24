import { useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ImportPanel } from '@/components/import-panel'
import { Panel, Pending } from '@/components/panel'
import { PageHeader } from '@/components/page-header'
import { Problem } from '@/components/problem'
import { Button } from '@/components/ui/button'
import { WizardAccountsStep } from '@/components/wizard-accounts-step'
import { WizardCategoriesStep } from '@/components/wizard-categories-step'
import { WizardWorkspaceStep } from '@/components/wizard-workspace-step'
import { hasFieldErrors, type Workspace } from '@/core/api'
import { nameMessage } from '@/core/names'
import { defaultName, newDraft, type Draft } from '@/core/workspace-draft'
import { apiPort, sendDraft, totalOf, type SendOutcome, type SendState } from '@/core/workspace-send'
import { uploadStarted } from '@/core/import-upload'
import { useImportNew } from '@/hooks/use-workspace-mutations'
import { useWorkspaces } from '@/hooks/use-workspaces'
import { cn } from '@/lib/utils'

// Loaded after a successful import: the Accounts page's cards and the category tiles would weigh on every start
const ImportedReview = lazy(() => import('@/components/imported-review'))

type Failure = Extract<SendOutcome, { ok: false }>
type Part = keyof Draft['skipped']

const WORKSPACE_STEP = 'workspace'
const EMPTY_EXPENSE_STEP = 'empty-expense'
const EMPTY_INCOME_STEP = 'empty-income'
const EMPTY_ACCOUNTS_STEP = 'empty-accounts'
const IMPORT_STEP = 'import'
const IMPORT_CATEGORIES_EXPENSE_STEP = 'import-categories-expense'
const IMPORT_CATEGORIES_INCOME_STEP = 'import-categories-income'
const IMPORT_ACCOUNTS_STEP = 'import-accounts'

// Each start's steps in order: Start empty drafts categories and accounts before Create; Import history chooses
// the file, then shows what arrived
const PATHS = {
  empty: [WORKSPACE_STEP, EMPTY_EXPENSE_STEP, EMPTY_INCOME_STEP, EMPTY_ACCOUNTS_STEP],
  import: [
    WORKSPACE_STEP,
    IMPORT_STEP,
    IMPORT_CATEGORIES_EXPENSE_STEP,
    IMPORT_CATEGORIES_INCOME_STEP,
    IMPORT_ACCOUNTS_STEP,
  ],
} as const satisfies Record<Draft['start'], readonly string[]>
type Step = (typeof PATHS)[Draft['start']][number]

// The part of the draft a Start empty step edits, and the part of the imported workspace a review step shows
const DRAFTED: Partial<Record<Step, Part>> = {
  [EMPTY_EXPENSE_STEP]: 'expense',
  [EMPTY_INCOME_STEP]: 'income',
  [EMPTY_ACCOUNTS_STEP]: 'accounts',
}
const REVIEWED: Partial<Record<Step, Part>> = {
  [IMPORT_CATEGORIES_EXPENSE_STEP]: 'expense',
  [IMPORT_CATEGORIES_INCOME_STEP]: 'income',
  [IMPORT_ACCOUNTS_STEP]: 'accounts',
}

const sentIn = (state: SendState | undefined) =>
  state ? (state.workspaceId ? 1 : 0) + Object.keys(state.created).length : 0

export function WorkspaceNewPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const workspaces = useWorkspaces()
  // A new workspace most likely keeps the currency of the latest one; read once, as the starting value
  const [draft, setDraft] = useState(() => ({
    ...newDraft(latestCurrency(workspaces.data) ?? 'EUR'),
    name: defaultName(workspaces.data?.map((workspace) => workspace.name) ?? []),
  }))
  const [step, setStep] = useState<Step>(WORKSPACE_STEP)
  const [sending, setSending] = useState<{ sent: number } | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  // A create Core refused, from either start, shown on the workspace step where the name and currency are
  const [sendError, setSendError] = useState<Error | null>(null)
  const [refusedName, setRefusedName] = useState<string | null>(null)
  // State lags a double tap within one frame; the ref does not
  const busy = useRef(false)
  const { t } = useTranslation()

  const name = draft.name.trim()
  const error = sendError
  const total = totalOf(draft)
  const path: readonly Step[] = PATHS[draft.start]
  const at = path.indexOf(step)
  const previous = path[at - 1]
  const next = path[at + 1]
  const drafted = DRAFTED[step]
  const reviewed = REVIEWED[step]
  const upload = useImportNew({ workspaceName: name, defaultCurrency: draft.currency }, (refused) => {
    setSendError(refused)
    setStep(WORKSPACE_STEP)
  })
  const imported = upload.data !== undefined && upload.data.status !== 'FAILED'
  const leave =
    upload.workspaceId === null ? (
      <Button type="button" variant="outline" onClick={() => setStep(WORKSPACE_STEP)} className="h-11">
        {t('workspaceNew.back')}
      </Button>
    ) : (
      // The workspace exists now: its name and currency are no longer the wizard's to change
      <Button
        type="button"
        variant="outline"
        onClick={() => void navigate(`/w/${upload.workspaceId}`)}
        className="h-11"
      >
        {t('workspaceNew.failed.open')}
      </Button>
    )

  // Arriving on a Start empty step takes its part back into the draft, should it have been skipped before
  const goTo = (target: Step) => {
    const part = DRAFTED[target]
    if (part) {
      setDraft((current) => ({ ...current, skipped: { ...current.skipped, [part]: false } }))
    }
    setStep(target)
  }

  const skip = () => {
    if (!drafted) {
      return
    }
    const skipped = { ...draft, skipped: { ...draft.skipped, [drafted]: true } }
    setDraft(skipped)
    if (next) {
      setStep(next)
    } else {
      void send(skipped)
    }
  }

  const submitWorkspace = (event: FormEvent) => {
    event.preventDefault()
    const problem = nameMessage(name)
    setRefusedName(problem)
    if (problem !== null) {
      return
    }
    if (draft.start === 'empty') {
      goTo(EMPTY_EXPENSE_STEP)
    } else {
      // A refused create's error belongs to the workspace step, not to the next file
      upload.reset()
      setStep(IMPORT_STEP)
    }
  }

  // Skip on the last step sends the draft it has just marked, before the state holding it renders
  const send = async (sent: Draft = draft) => {
    if (busy.current) {
      return
    }
    busy.current = true
    const state = failure?.state
    setSending({ sent: sentIn(state) })
    const outcome = await sendDraft({ ...sent, name: sent.name.trim() }, apiPort, state, (count) =>
      setSending({ sent: count }),
    )
    busy.current = false
    setSending(null)
    await queryClient.invalidateQueries({ queryKey: ['workspaces'] })
    if (outcome.ok) {
      void navigate(`/w/${outcome.workspaceId}`)
    } else if (outcome.state.workspaceId === null) {
      setFailure(null)
      setSendError(outcome.error)
      setStep(WORKSPACE_STEP)
    } else {
      setFailure(outcome)
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={t('workspaceNew.title')} />
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-1.5" aria-hidden>
          {path.map((segment, index) => (
            <span
              key={segment}
              className={cn('h-1 flex-1 rounded-full bg-muted', index <= at && 'bg-foreground')}
            />
          ))}
        </div>
        <span className="text-caption text-muted-foreground">
          {t('workspaceNew.step', { n: at + 1, total: path.length })}
        </span>
      </div>

      {step === WORKSPACE_STEP && (
        <Panel title={t('workspaceNew.panel')}>
          <form onSubmit={submitWorkspace} className="flex flex-col gap-5">
            <WizardWorkspaceStep
              draft={draft}
              error={error}
              refused={refusedName}
              onChange={(changed) => {
                setDraft(changed)
                setRefusedName(null)
                setSendError(null)
              }}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={!name} className="h-11 rounded-control px-5 font-bold">
                {t('workspaceNew.next')}
              </Button>
              {error && !hasFieldErrors(error) && <Problem error={error} />}
            </div>
          </form>
        </Panel>
      )}

      {/* Kept mounted behind the other steps, so Back and a refused create keep the source and file chosen */}
      {draft.start === 'import' && (
        <div hidden={step !== IMPORT_STEP}>
          <Panel title={name}>
            <ImportPanel
              workspaceName={name}
              workspaceId={upload.workspaceId}
              upload={upload}
              actions={leave}
            />
            {/* A failed import's result has its own Retry, so the way out stays under it */}
            {uploadStarted(upload) && !upload.isPending && !imported && (
              <div className="flex flex-wrap items-center gap-2 border-t pt-3">{leave}</div>
            )}
            {imported && (
              <div className="flex justify-end border-t pt-3">
                <Button
                  type="button"
                  onClick={() => setStep(IMPORT_CATEGORIES_EXPENSE_STEP)}
                  className="h-11 px-5 font-bold"
                >
                  {t('workspaceNew.next')}
                </Button>
              </div>
            )}
          </Panel>
        </div>
      )}

      {reviewed && previous && upload.workspaceId && (
        <Suspense fallback={<Pending>{t('common.loading')}</Pending>}>
          <ImportedReview
            workspaceId={upload.workspaceId}
            name={name}
            shows={reviewed}
            onBack={() => setStep(previous)}
            onNext={next && (() => setStep(next))}
            onOpen={() => void navigate(`/w/${upload.workspaceId}`)}
          />
        </Suspense>
      )}

      {drafted && (
        <Panel title={name}>
          {/* Frozen once anything has gone out: a retry sends the draft as it was */}
          <div inert={sending !== null || failure !== null}>
            {drafted !== 'accounts' ? (
              <WizardCategoriesStep
                // Its own instance per branch, so the opened category and a search never carry over to the other
                key={drafted}
                branch={drafted}
                tree={draft[drafted]}
                onChange={(tree) => setDraft((current) => ({ ...current, [drafted]: tree }))}
              />
            ) : (
              <WizardAccountsStep
                accounts={draft.accounts}
                defaultCurrency={draft.currency}
                onChange={(accounts) => setDraft((current) => ({ ...current, accounts }))}
              />
            )}
          </div>

          {failure ? (
            <div role="alert" className="flex flex-col gap-3 rounded-xl border border-destructive/40 p-4">
              <p className="text-sm font-bold">{t('workspaceNew.failed.title')}</p>
              {failure.unsent.length > 0 && (
                <p className="text-sm">
                  {t('workspaceNew.failed.text')} {failure.unsent.join(', ')}
                </p>
              )}
              <Problem error={failure.error} />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={sending !== null}
                  onClick={() => void navigate(`/w/${failure.state.workspaceId}`)}
                  className="h-11"
                >
                  {t('workspaceNew.failed.open')}
                </Button>
                <Button
                  type="button"
                  disabled={sending !== null}
                  onClick={() => void send()}
                  className="h-11 font-bold"
                >
                  {sending
                    ? t('workspaceNew.sending', { sent: sending.sent, total })
                    : t('workspaceNew.failed.retry')}
                </Button>
              </div>
            </div>
          ) : (
            <WizardFooter
              disabled={sending !== null}
              label={
                sending
                  ? t('workspaceNew.sending', { sent: sending.sent, total })
                  : t(next ? 'workspaceNew.next' : 'workspaceNew.create')
              }
              onBack={() => previous && goTo(previous)}
              onSkip={skip}
              onNext={() => (next ? goTo(next) : void send())}
            />
          )}
        </Panel>
      )}
    </div>
  )
}

function WizardFooter({
  disabled,
  label,
  onBack,
  onSkip,
  onNext,
}: {
  disabled: boolean
  label: string
  onBack: () => void
  onSkip: () => void
  onNext: () => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-center gap-2 border-t pt-3">
      <Button type="button" variant="outline" disabled={disabled} onClick={onBack} className="h-11">
        {t('workspaceNew.back')}
      </Button>
      <span className="flex-1" />
      <Button type="button" variant="ghost" disabled={disabled} onClick={onSkip} className="h-11">
        {t('workspaceNew.skip')}
      </Button>
      <Button type="button" disabled={disabled} onClick={onNext} className="h-11 px-5 font-bold">
        {label}
      </Button>
    </div>
  )
}

const latestCurrency = (workspaces: Workspace[] | undefined) =>
  workspaces?.reduce<Workspace | undefined>(
    (latest, each) => (!latest || each.createdAt > latest.createdAt ? each : latest),
    undefined,
  )?.defaultCurrency
