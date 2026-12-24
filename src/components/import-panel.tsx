import { CircleAlert, CircleCheck, FileUp, LoaderCircle, TriangleAlert } from 'lucide-react'
import { useState, type DragEvent, type FormEvent, type ReactNode } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Panel, Pending } from '@/components/panel'
import { Problem } from '@/components/problem'
import { Button } from '@/components/ui/button'
import { ApiError, type ImportJob } from '@/core/api'
import { formatBytes, formatCount } from '@/core/format'
import { diagnosticLabel, entityCount, groupDiagnostics, problemLabel } from '@/core/import-labels'
import { importSources, type ImportSource } from '@/core/import-sources'
import { uploadTimedOut, type ImportUpload } from '@/core/import-upload'
import { useWorkspaceSince } from '@/hooks/use-workspaces'
import { cn } from '@/lib/utils'

// Enough to act on; a file this broken is fixed at its source, not read problem by problem here
const SHOWN_PROBLEMS = 20

type Named = { id: string; name: string }

// An import from choosing the file to its result, for the import page and the new-workspace wizard. The workspace
// may not exist until the upload starts, so it is named by name; its id is there once anything was uploaded.
// `actions` lead the Import button's row, pushing it to the far end, while the file is being chosen.
export function ImportPanel({
  workspaceName,
  workspaceId,
  upload,
  actions,
}: {
  workspaceName: string
  workspaceId: string | null
  upload: ImportUpload
  actions?: ReactNode
}) {
  // Held here, not in the picker, which the running state replaces: a refused create returns to the file chosen
  const [choice, setChoice] = useState<Choice>({ sourceId: importSources[0]!.id, file: null })
  const { t } = useTranslation()

  // Each of these follows an upload, so the workspace exists by then
  if (upload.data) {
    return (
      <ImportResult
        job={upload.data}
        workspace={{ id: workspaceId!, name: workspaceName }}
        onRetry={() => upload.reset()}
      />
    )
  }
  if (uploadTimedOut(upload)) {
    return (
      <ImportTimedOut workspace={{ id: workspaceId!, name: workspaceName }} onRetry={() => upload.reset()} />
    )
  }
  if (upload.isPending) {
    return (
      <section
        role="status"
        className="flex min-h-72 flex-col items-center justify-center gap-4 rounded-2xl border bg-card px-6 py-10 text-center"
      >
        <LoaderCircle
          className="size-16 animate-spin text-(--ws) motion-reduce:animate-[spin_3s_linear_infinite]"
          strokeWidth={1.5}
          aria-hidden
        />
        <h2 className="text-lg font-bold">{t('import.importing')}</h2>
        <p className="max-w-sm text-sm wrap-anywhere text-muted-foreground">
          {t('import.importingText', { workspace: workspaceName })}
        </p>
      </section>
    )
  }
  return (
    <DumpPicker
      workspaceName={workspaceName}
      choice={choice}
      onChoose={setChoice}
      onImport={(source, file) => upload.mutate({ source, file })}
      error={upload.error}
      actions={actions}
    />
  )
}

// The importer's refusal of the file itself, before Core saw anything: its code is the importer's, outside Core's
// enum, so compared as a string. Its message names the record at fault, which is what fixing the file needs
const refusedFile = (error: Error | null) =>
  error instanceof ApiError && String(error.problem?.code) === 'INVALID_DUMP' ? error.message : undefined

type Choice = { sourceId: string; file: File | null }

function DumpPicker({
  workspaceName,
  choice: { sourceId, file },
  onChoose,
  onImport,
  error,
  actions,
}: {
  workspaceName: string
  choice: Choice
  onChoose: (choice: Choice) => void
  onImport: (source: ImportSource, file: File) => void
  error: Error | null
  actions?: ReactNode
}) {
  const setFile = (chosen: File | null) => onChoose({ sourceId, file: chosen })
  const [dragging, setDragging] = useState(false)
  const source = importSources.find((each) => each.id === sourceId)!
  const tooBig = file !== null && file.size > source.maxBytes
  const { t } = useTranslation()

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    const dropped = event.dataTransfer.files[0]
    if (dropped) {
      setFile(dropped)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (file && !tooBig) {
      onImport(source, file)
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <Pending>{t('import.intro')}</Pending>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-caption text-muted-foreground">{t('import.from')}</legend>
        <div className="flex flex-wrap gap-2">
          {importSources.map((each) => (
            <label
              key={each.id}
              className={cn(
                'flex min-h-11 cursor-pointer items-center rounded-control border bg-card px-4 text-sm font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                each.id === sourceId && 'border-foreground',
              )}
            >
              <input
                type="radio"
                name="source"
                value={each.id}
                checked={each.id === sourceId}
                onChange={() => onChoose({ sourceId: each.id, file: null })}
                className="sr-only"
              />
              {each.name}
            </label>
          ))}
        </div>
      </fieldset>

      {/* Above the drop zone, where the next file goes, so the reason is read before choosing it */}
      {refusedFile(error) && (
        <section
          role="alert"
          className="flex flex-col gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-5"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-destructive">
            <CircleAlert className="size-5 shrink-0" aria-hidden />
            {t('import.failed')}
          </h2>
          <p className="text-sm font-semibold break-words text-destructive">{refusedFile(error)}</p>
          <p className="text-sm wrap-anywhere">{t('import.stillEmpty', { workspace: workspaceName })}</p>
        </section>
      )}

      <label
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          'flex min-h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-muted-foreground/30 bg-card px-4 py-8 text-center has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
          dragging && 'border-(--ws) bg-(--ws-soft)',
        )}
      >
        <input
          type="file"
          className="sr-only"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <FileUp className="size-8 text-muted-foreground" aria-hidden />
        {file ? (
          <>
            <span className="text-row font-bold break-all">{file.name}</span>
            <span className="text-caption text-muted-foreground">
              {t('import.chosen', { size: formatBytes(file.size) })}
            </span>
          </>
        ) : (
          <>
            <span className="text-row font-bold">
              <Trans
                i18nKey="import.drop"
                components={{
                  desktop: <span className="hidden md:inline" />,
                  u: <span className="underline underline-offset-4" />,
                }}
              />
            </span>
            <span className="text-caption text-muted-foreground">
              {t('import.fileHint', {
                file: t(`importSources.${source.id}.file`),
                size: formatBytes(source.maxBytes),
              })}
            </span>
          </>
        )}
      </label>
      {tooBig && (
        <p className="text-sm text-destructive">
          {t('import.tooBig', {
            size: formatBytes(file.size),
            source: source.name,
            max: formatBytes(source.maxBytes),
          })}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {actions}
        <Button
          type="submit"
          disabled={!file || tooBig}
          className={cn('h-11 rounded-control px-5 font-bold', actions && 'ml-auto')}
        >
          {t('import.submit')}
        </Button>
        {error && !refusedFile(error) && (
          // Beside the actions it takes a line of its own, under the buttons
          <div className={cn(actions && 'basis-full')}>
            <Problem error={error} />
          </div>
        )}
      </div>
    </form>
  )
}

// Mounted when the upload timed out; only a read of the workspace made after that says how the import ended
function ImportTimedOut({ workspace, onRetry }: { workspace: Named; onRetry: () => void }) {
  const [since] = useState(Date.now)
  const settled = useWorkspaceSince(workspace.id, since)
  const { t } = useTranslation()

  if (!settled || settled.status === 'IMPORTING') {
    return (
      <Panel title={t('import.timedOut.checking.title')}>
        <Pending>{t('import.timedOut.checking.text')}</Pending>
      </Panel>
    )
  }
  if (settled.status === 'NEW') {
    return (
      <Panel title={t('import.failed')}>
        <Pending>{t('import.timedOut.lost', { workspace: workspace.name })}</Pending>
        <div>
          <Button onClick={onRetry} className="h-11 rounded-control px-5 font-bold">
            {t('import.retry')}
          </Button>
        </div>
      </Panel>
    )
  }
  return (
    <Panel title={t('import.done', { workspace: workspace.name })}>
      <Pending>{t('import.timedOut.landed')}</Pending>
      <div>
        <Button asChild className="h-11 rounded-control px-5 font-bold">
          <Link to={`/w/${workspace.id}`}>{t('import.open')}</Link>
        </Button>
      </div>
    </Panel>
  )
}

function ImportResult({
  job,
  workspace,
  onRetry,
}: {
  job: ImportJob
  workspace: Named
  onRetry: () => void
}) {
  const { t } = useTranslation()

  if (job.status !== 'FAILED') {
    const counts = [
      ['accounts', job.accounts],
      ['categories', job.categories],
      ['operations', job.operations],
      ['transfers', job.transfers],
      ['anchors', job.anchors],
    ] as const
    return (
      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
          <h2 className="flex items-center gap-2 text-base font-bold wrap-anywhere">
            <CircleCheck className="size-5 shrink-0 text-positive" aria-hidden />
            {t('import.done', { workspace: workspace.name })}
          </h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {counts.map(([key, n]) => (
              // Figures on the tile's floor, so a label wrapping onto two lines does not lower its figure alone
              <div
                key={key}
                className="flex flex-col justify-between gap-0.5 rounded-xl bg-muted px-3 py-2.5"
              >
                <dt className="text-xs text-muted-foreground">{t(`import.counts.${key}`)}</dt>
                <dd className="text-xl font-extrabold">{formatCount(n)}</dd>
              </div>
            ))}
          </dl>
          <div>
            <Button asChild className="h-11 rounded-control px-5 font-bold">
              <Link to={`/w/${workspace.id}`}>{t('import.open')}</Link>
            </Button>
          </div>
        </section>
        <Diagnostics job={job} />
      </div>
    )
  }

  const shown = job.problems.slice(0, SHOWN_PROBLEMS)
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-2xl border border-destructive/30 bg-card p-5">
        <h2 className="flex items-center gap-2 text-base font-bold text-destructive">
          <CircleAlert className="size-5" aria-hidden />
          {t('import.failed')}
        </h2>
        <Pending>
          {job.message ?? t('import.refused')} {t('import.stillEmpty', { workspace: workspace.name })}
        </Pending>
        {shown.length > 0 && (
          <ul className="flex flex-col">
            {shown.map((problem, index) => (
              <li key={index} className="flex flex-col gap-0.5 border-t py-2.5">
                <span className="text-sm font-semibold">{problemLabel(problem.code)}</span>
                <span className="text-sm">{problem.message}</span>
                <span className="text-xs text-muted-foreground">
                  {problem.field
                    ? t('import.affectedField', {
                        entities: entityCount(problem.aggregateType, problem.affectedCount),
                        field: problem.field,
                      })
                    : t('import.affected', {
                        entities: entityCount(problem.aggregateType, problem.affectedCount),
                      })}
                </span>
              </li>
            ))}
          </ul>
        )}
        {job.problems.length > shown.length && (
          <p className="text-xs text-muted-foreground">
            {t('import.more', { count: job.problems.length - shown.length })}
          </p>
        )}
        <div>
          <Button onClick={onRetry} className="h-11 rounded-control px-5 font-bold">
            {t('import.retry')}
          </Button>
        </div>
      </section>
      <Diagnostics job={job} />
    </div>
  )
}

// What the importer noticed in the source without refusing it: skipped records, anomalies
function Diagnostics({ job }: { job: ImportJob }) {
  const { t } = useTranslation()
  if (job.diagnostics.length === 0) {
    return null
  }
  return (
    <Panel title={t('import.notes')}>
      <ul className="flex flex-col">
        {groupDiagnostics(job.diagnostics).map((group) => (
          <li key={group.code} className="flex gap-3 border-t py-2.5">
            <TriangleAlert
              className={cn(
                'mt-0.5 size-4 shrink-0',
                group.severity === 'ERROR' ? 'text-destructive' : 'text-muted-foreground',
              )}
              aria-label={t(group.severity === 'ERROR' ? 'import.error' : 'import.warning')}
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-semibold">
                {t('import.diagnostic', { label: diagnosticLabel(group.code), count: group.count })}
              </span>
              {/* A count beside a detail only when several share the heading, else it repeats the heading's */}
              {group.details.map(({ detail, count }) => (
                <span key={detail} className="text-xs text-muted-foreground">
                  {group.details.length > 1 ? t('import.diagnosticDetail', { detail, count }) : detail}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
