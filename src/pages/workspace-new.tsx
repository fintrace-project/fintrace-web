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
import { newDraft, type Draft } from '@/core/workspace-draft'
import { apiPort, sendDraft, totalOf, type SendOutcome, type SendState } from '@/core/workspace-send'
import { uploadStarted } from '@/core/import-upload'
import { useImportNew } from '@/hooks/use-workspace-mutations'
import { useWorkspaces } from '@/hooks/use-workspaces'
import { cn } from '@/lib/utils'

// Loaded after a successful import: the Accounts page's cards and the category tiles would weigh on every start
const ImportedReview = lazy(() => import('@/components/imported-review'))

type Step = 1 | 2 | 3 | 4 | 5
type DraftStep = Exclude<Step, 5>
type Failure = Extract<SendOutcome, { ok: false }>

// Start empty drafts categories and accounts before Create; Import history chooses the file, then shows what
// arrived: expense, income, accounts
const STEPS: Record<Draft['start'], Step[]> = { empty: [1, 2, 3, 4], import: [1, 2, 3, 4, 5] }
const SKIPPABLE = { 2: 'expense', 3: 'income', 4: 'accounts' } as const satisfies Record<
  Exclude<DraftStep, 1>,
  keyof Draft['skipped']
>

const sentIn = (state: SendState | undefined) =>
  state ? (state.workspaceId ? 1 : 0) + Object.keys(state.created).length : 0

export function WorkspaceNewPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const workspaces = useWorkspaces()
  // A new workspace most likely keeps the currency of the latest one; read once, as the starting value
  const [draft, setDraft] = useState(() => newDraft(latestCurrency(workspaces.data) ?? 'EUR'))
  const [step, setStep] = useState<Step>(1)
  const [sending, setSending] = useState<{ sent: number } | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  // A create Core refused, from either start, shown on step 1 where the name and currency are
  const [sendError, setSendError] = useState<Error | null>(null)
  // State lags a double tap within one frame; the ref does not
  const busy = useRef(false)
  const { t } = useTranslation()

  const name = draft.name.trim()
  const error = sendError
  const total = totalOf(draft)
  const steps = STEPS[draft.start]
  const upload = useImportNew({ workspaceName: name, defaultCurrency: draft.currency }, (refused) => {
    setSendError(refused)
    setStep(1)
  })
  const imported = upload.data !== undefined && upload.data.status !== 'FAILED'
  const leave =
    upload.workspaceId === null ? (
      <Button type="button" variant="outline" onClick={() => setStep(1)} className="h-11">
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

  const goTo = (next: DraftStep) => {
    if (next !== 1) {
      setDraft((current) => ({ ...current, skipped: { ...current.skipped, [SKIPPABLE[next]]: false } }))
    }
    setStep(next)
  }

  const skip = () => {
    if (step === 1 || step === 5) {
      return
    }
    const skipped = { ...draft, skipped: { ...draft.skipped, [SKIPPABLE[step]]: true } }
    setDraft(skipped)
    if (step === 4) {
      void send(skipped)
    } else {
      setStep((step + 1) as Step)
    }
  }

  const submitWorkspace = (event: FormEvent) => {
    event.preventDefault()
    if (draft.start === 'empty') {
      goTo(2)
    } else {
      // A refused create's error belongs to step 1, not to the next file
      upload.reset()
      setStep(2)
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
      setStep(1)
    } else {
      setFailure(outcome)
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={t('workspaceNew.title')} />
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-1.5" aria-hidden>
          {steps.map((segment) => (
            <span
              key={segment}
              className={cn('h-1 flex-1 rounded-full bg-muted', segment <= step && 'bg-foreground')}
            />
          ))}
        </div>
        <span className="text-caption text-muted-foreground">
          {t('workspaceNew.step', { n: step, total: steps.length })}
        </span>
      </div>

      {step === 1 && (
        <Panel title={t('workspaceNew.panel')}>
          <form onSubmit={submitWorkspace} className="flex flex-col gap-5">
            <WizardWorkspaceStep
              draft={draft}
              error={error}
              onChange={(changed) => {
                setDraft(changed)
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

      {/* Kept mounted behind step 1, so Back and a refused create keep the source and file chosen */}
      {draft.start === 'import' && (
        <div hidden={step !== 2}>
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
                <Button type="button" onClick={() => setStep(3)} className="h-11 px-5 font-bold">
                  {t('workspaceNew.next')}
                </Button>
              </div>
            )}
          </Panel>
        </div>
      )}

      {draft.start === 'import' && step >= 3 && upload.workspaceId && (
        <Suspense fallback={<Pending>{t('common.loading')}</Pending>}>
          <ImportedReview
            workspaceId={upload.workspaceId}
            name={name}
            step={step as 3 | 4 | 5}
            onBack={() => setStep((step - 1) as Step)}
            onNext={() => setStep((step + 1) as Step)}
            onOpen={() => void navigate(`/w/${upload.workspaceId}`)}
          />
        </Suspense>
      )}

      {draft.start === 'empty' && step !== 1 && (
        <Panel title={name}>
          {/* Frozen once anything has gone out: a retry sends the draft as it was */}
          <div inert={sending !== null || failure !== null}>
            {step === 2 || step === 3 ? (
              <WizardCategoriesStep
                // Its own instance per branch, so the opened category and a search never carry over to the other
                key={SKIPPABLE[step]}
                branch={SKIPPABLE[step]}
                tree={draft[SKIPPABLE[step]]}
                onChange={(tree) => setDraft((current) => ({ ...current, [SKIPPABLE[step]]: tree }))}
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
                  : t(step === 4 ? 'workspaceNew.create' : 'workspaceNew.next')
              }
              onBack={() => goTo((step - 1) as DraftStep)}
              onSkip={skip}
              onNext={() => (step === 4 ? void send() : goTo((step + 1) as DraftStep))}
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
