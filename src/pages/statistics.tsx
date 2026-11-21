import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useSearchParams } from 'react-router'
import { Panel } from '@/components/panel'
import { CategoryBreakdown } from '@/components/category-breakdown'
import { KindToggle } from '@/components/form-header'
import { PageHeader } from '@/components/page-header'
import { Chips, PeriodPicker } from '@/components/period-bar'
import type { CategoryKind } from '@/core/api'
import { displayCurrency } from '@/core/currencies'
import { isoDate } from '@/core/dates'
import { parsePeriod, periodParam, periodWindow } from '@/core/periods'
import { useCurrencyTotals } from '@/hooks/use-accounts'
import { useWorkspace } from '@/hooks/use-workspaces'
import { cn } from '@/lib/utils'

// Each branch's column, and the URL parameter holding the level it is drilled into
const BRANCHES: { kind: CategoryKind; param: string; title: 'statistics.expenses' | 'statistics.income' }[] =
  [
    { kind: 'EXPENSE', param: 'expense', title: 'statistics.expenses' },
    { kind: 'INCOME', param: 'income', title: 'statistics.income' },
  ]

// The category breakdown (4.11): expenses beside income from `md`, one at a time behind a switch on a phone, as
// the Categories page lays its branches out. Everything shown is in the URL — the phone's branch, period,
// currency and each column's level — so Back goes up a level and a view can be linked.
export function StatisticsPage() {
  // WorkspaceLayout renders this page only for a workspace id it has found
  const workspaceId = useParams().workspaceId!
  const workspace = useWorkspace(workspaceId)!
  const { t } = useTranslation()
  const [today] = useState(() => isoDate(new Date()))
  const [params, setParams] = useSearchParams()

  const kind: CategoryKind = params.get('kind') === 'INCOME' ? 'INCOME' : 'EXPENSE'
  const period = parsePeriod(params.get('period'), today)
  const window = periodWindow(period, today)
  const held = useCurrencyTotals(workspaceId).data?.byCurrency.map((amount) => amount.currency) ?? []
  const currency = displayCurrency(held, params.get('currency') ?? undefined, workspace.defaultCurrency)

  // Drilling is a step Back undoes; the controls replace the entry, so Back leaves the page rather than
  // replaying every tap
  const update = (changes: Record<string, string | undefined>, push = false) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value === undefined) next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: !push },
    )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('sections.statistics')}
        actions={
          // A wide screen shows both branches, so there is nothing to switch
          <div className="md:hidden">
            <KindToggle
              value={kind}
              onChange={(next) => update({ kind: next === 'INCOME' ? 'INCOME' : undefined })}
              kinds={BRANCHES.map((branch) => branch.kind)}
            />
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <PeriodPicker
          workspaceId={workspaceId}
          period={period}
          today={today}
          onPick={(next) =>
            update({
              period:
                next.kind === 'month' && next.month === today.slice(0, 7) ? undefined : periodParam(next),
            })
          }
        />
        {held.length > 1 && (
          <Chips
            label={t('statistics.currency')}
            options={held.map((code) => ({ value: code, label: code }))}
            value={currency}
            onPick={(value) => update({ currency: value })}
          />
        )}
        <p className="text-sm text-muted-foreground sm:ml-auto">{t('statistics.scope', { currency })}</p>
      </div>

      <div className="grid items-start gap-4 md:grid-cols-2">
        {BRANCHES.map((branch) => (
          <Panel
            key={branch.kind}
            title={t(branch.title)}
            className={cn('min-w-0', branch.kind !== kind && 'hidden md:flex')}
          >
            <CategoryBreakdown
              workspaceId={workspaceId}
              kind={branch.kind}
              currency={currency}
              window={window}
              categoryId={params.get(branch.param) ?? undefined}
              onOpen={(id) => update({ [branch.param]: id }, true)}
            />
          </Panel>
        ))}
      </div>
    </div>
  )
}
