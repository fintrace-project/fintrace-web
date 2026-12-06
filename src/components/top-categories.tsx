import { Ellipsis } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CategoryBar, CategoryRow, type Segment } from '@/components/category-bar'
import { EntityIcon } from '@/components/entity-icon'
import { ConvertedScope } from '@/components/converted-scope'
import { CoverageNote } from '@/components/coverage-note'
import type { CategoryKind, CurrencyAmounts } from '@/core/api'
import { amountIn } from '@/core/category-breakdown'
import { nothingConverted, uncoveredIn } from '@/core/currencies'
import type { DateWindow } from '@/core/charts/windows'
import { formatMoney } from '@/core/format'
import { useCategories } from '@/hooks/use-categories'
import { useTopCategories } from '@/hooks/use-top-categories'

// The `limit` largest top-level categories of one kind over a period as Core ranked them, every currency converted
// into `currency`, Core's "other" last — the rest summed by Core, never here (3.8c, 4.13c). A row Core could not
// convert at all is left out; with nothing converted the list falls back to the currency's own rows.
export function TopCategoriesList({
  workspaceId,
  kind,
  currency,
  limit,
  window,
  accountIds,
  only = false,
  thisMonth = false,
  note = false,
}: {
  workspaceId: string
  kind: CategoryKind
  currency: string
  limit: number
  // All time when absent
  window?: DateWindow
  // Every account when absent or empty
  accountIds?: string[]
  // The currency's own operations alone, nothing converted into it
  only?: boolean
  // Says "this month" rather than "this period" when there is nothing
  thisMonth?: boolean
  // Names what the figures leave out, where the list is the whole card
  note?: boolean
}) {
  const { t } = useTranslation()
  const converted = useTopCategories(workspaceId, kind, currency, limit, window, { accountIds, only }).data
  // With nothing converted Core ranks every currency unconverted, so the currency's own ranking is asked for instead
  const unavailable = !!converted && nothingConverted(converted.total)
  const own = useTopCategories(workspaceId, kind, currency, limit, window, {
    only: true,
    enabled: unavailable,
    accountIds,
  }).data
  const top = unavailable ? own : converted
  const categories = useCategories(workspaceId).data
  const income = kind === 'INCOME'

  if (!top) {
    return <CategoryBar segments={[]} />
  }
  const figureOf = (amounts: CurrencyAmounts) =>
    unavailable ? amountIn(amounts, currency) : amounts.converted?.total
  const rows = top.rows.flatMap((row) => {
    const total = figureOf(row.total)
    return total ? [{ id: row.categoryId, total }] : []
  })
  const other = figureOf(top.other)
  const coverage = note && (
    <div className="flex flex-col gap-1">
      <ConvertedScope figures={[top.total]} currency={currency} />
      <CoverageNote missing={uncoveredIn(top.total)} unavailable={unavailable} currency={currency} />
    </div>
  )

  if (rows.length === 0) {
    return (
      <>
        <CategoryBar segments={[]} />
        <p className="text-xs text-muted-foreground">
          {thisMonth
            ? t(income ? 'totals.noIncome' : 'totals.noExpenses')
            : t(income ? 'statistics.noIncome' : 'statistics.noExpenses')}
        </p>
        {coverage}
      </>
    )
  }
  const segments: Segment[] = rows.map((row) => ({ key: row.id, total: row.total, colorId: row.id }))
  return (
    <>
      <CategoryBar segments={other ? [...segments, { key: 'other', total: other }] : segments} />
      <ul
        aria-label={t(income ? 'totals.incomeByCategory' : 'totals.expensesByCategory')}
        className="flex flex-col gap-1.5 text-sm"
      >
        {rows.map((row) => {
          const category = categories?.find((each) => each.id === row.id)
          const name = category?.name ?? ''
          return (
            <CategoryRow
              key={row.id}
              label={name}
              amount={formatMoney(row.total, currency)}
              colorId={row.id}
              icon={
                <EntityIcon
                  entity={{ id: row.id, name, icon: category?.icon }}
                  className="size-6 rounded-full text-[0.625rem]"
                />
              }
            />
          )
        })}
        {other ? (
          <CategoryRow
            label={t('totals.other')}
            amount={formatMoney(other, currency)}
            icon={
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
              >
                <Ellipsis className="size-3.5" />
              </span>
            }
          />
        ) : null}
      </ul>
      {coverage}
    </>
  )
}
