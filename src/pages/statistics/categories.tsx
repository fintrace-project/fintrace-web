import { useTranslation } from 'react-i18next'
import { Panel } from '@/components/panel'
import { CategoryBreakdown } from '@/components/category-breakdown'
import { KindToggle } from '@/components/form-header'
import type { CategoryKind } from '@/core/api'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'
import { cn } from '@/lib/utils'

// Each branch's column, and the URL parameter holding the level it is drilled into
const BRANCHES: { kind: CategoryKind; param: string; title: 'statistics.expenses' | 'statistics.income' }[] =
  [
    { kind: 'EXPENSE', param: 'expense', title: 'statistics.expenses' },
    { kind: 'INCOME', param: 'income', title: 'statistics.income' },
  ]

// The Statistics page's Categories tab, the category breakdown (4.11): expenses beside income from `md`, one at a
// time behind a switch on a phone, as the Categories page lays its branches out. The phone's branch and each
// column's level are in the URL beside the filters, so Back goes up a level and a view can be linked.
export function CategoriesTab() {
  const { t } = useTranslation()
  const { workspaceId, window, accountIds, all, currency, params, update } = useStatisticsFilters()
  const kind: CategoryKind = params.get('kind') === 'INCOME' ? 'INCOME' : 'EXPENSE'

  return (
    <div className="flex flex-col gap-6">
      {/* A wide screen shows both branches, so there is nothing to switch */}
      <div className="md:hidden">
        <KindToggle
          value={kind}
          onChange={(next) => update({ kind: next === 'INCOME' ? 'INCOME' : undefined })}
          kinds={BRANCHES.map((branch) => branch.kind)}
        />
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
              accountIds={accountIds}
              // All converts every currency into the workspace's; a currency picked shows its own operations
              only={!all}
              categoryId={params.get(branch.param) ?? undefined}
              // Drilling is a step Back undoes
              onOpen={(id) => update({ [branch.param]: id }, true)}
            />
          </Panel>
        ))}
      </div>
    </div>
  )
}
