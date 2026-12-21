import { Trans, useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { ApiError, EdgeChallengeError, ForbiddenError, problemOf } from '@/core/api'

// Refusals a user can walk into, said in our words; Core's `detail` stays a developer's, naming ids
const OWN_WORDS = ['WORKSPACE_READ_ONLY', 'ACCOUNT_ARCHIVED', 'CATEGORY_ARCHIVED'] as const
type OwnWords = (typeof OWN_WORDS)[number]
const inOwnWords = (code: string | undefined): code is OwnWords =>
  (OWN_WORDS as readonly (string | undefined)[]).includes(code)

// A known code reads a sentence from en.yml, any other Core's `detail`; on a server failure its trace id is
// what to quote when reporting it. Without a detail the error's own message is a developer's, so the user
// reads a sentence from en.yml instead.
export function Problem({ error, onReload }: { error: Error; onReload?: () => void }) {
  const { t } = useTranslation()
  const problem = problemOf(error)
  const code = problem?.code

  if (problem?.code === 'VERSION_CONFLICT' && onReload) {
    return (
      <span role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
        {t('errors.changedElsewhere')}
        <Button type="button" variant="outline" className="h-11 md:h-9" onClick={onReload}>
          {t('common.reload')}
        </Button>
      </span>
    )
  }
  if (error instanceof ForbiddenError || error instanceof EdgeChallengeError) {
    return (
      <span role="alert" className="text-sm text-destructive">
        {t(error instanceof ForbiddenError ? 'errors.forbidden' : 'errors.challenged')}
      </span>
    )
  }

  // fetch rejects with a TypeError when the request never got an answer
  const message =
    (inOwnWords(code) ? t(`errors.code.${code}`) : undefined) ??
    problem?.detail ??
    (error instanceof ApiError
      ? t('errors.serverAnswered', { status: error.status })
      : error instanceof TypeError
        ? t('errors.network')
        : t('errors.unexpected'))

  return (
    <span role="alert" className="flex flex-col gap-0.5 text-sm text-destructive">
      {message}
      {problem?.traceId && problem.status >= 500 && (
        <span className="text-xs text-muted-foreground">
          <Trans
            i18nKey="errors.reference"
            values={{ traceId: problem.traceId }}
            components={{ code: <code className="select-all" /> }}
          />
        </span>
      )}
    </span>
  )
}
