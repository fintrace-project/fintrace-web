import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BalanceWidget } from '@/components/balance-widget'
import { ConvertedScope } from '@/components/converted-scope'
import { CoverageNote } from '@/components/coverage-note'
import { TopCategoriesList } from '@/components/top-categories'
import type { CurrencyAmounts, Workspace } from '@/core/api'
import { amountIn } from '@/core/category-breakdown'
import { monthSoFar } from '@/core/charts/windows'
import { nothingConverted, uncoveredIn } from '@/core/currencies'
import { isoDate } from '@/core/dates'
import { Link } from 'react-router'
import { formatMonth, splitMoney } from '@/core/format'
import { useYearOfMonths } from '@/hooks/use-cashflow'
import { cn } from '@/lib/utils'

type Side = 'income' | 'expense'

const TOP_CATEGORIES = 4

// One side of the month: its label, Core's figure for the month's bucket signed from its side as the feeds sign an
// operation, and under it its top categories
function MonthSide({
  workspaceId,
  side,
  amount,
  currency,
  size,
}: {
  workspaceId: string
  side: Side
  amount?: number
  currency: string
  // The headline's type size, the two sides' one
  size: string
}) {
  const { t } = useTranslation()
  const [today] = useState(() => isoDate(new Date()))
  const income = side === 'income'
  const figure = amount === undefined ? undefined : splitMoney(amount, currency)

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <h3 className="text-caption text-xs text-muted-foreground">
        {t(income ? 'totals.income' : 'totals.expenses')}
      </h3>
      {figure ? (
        <p
          className={cn(
            'leading-none font-extrabold tracking-tight whitespace-nowrap',
            size,
            income ? 'text-positive' : 'text-negative',
          )}
        >
          {income ? '+' : '−'}
          {figure.whole}
          <span className="text-[0.67em] opacity-60">{figure.fraction}</span>
        </p>
      ) : (
        <p aria-hidden className="text-3xl leading-none font-extrabold text-muted-foreground/40">
          —
        </p>
      )}
      <TopCategoriesList
        workspaceId={workspaceId}
        kind={income ? 'INCOME' : 'EXPENSE'}
        currency={currency}
        limit={TOP_CATEGORIES}
        // The span of the cashflow bucket the headline shows, so the rows add up to it
        window={monthSoFar(today)}
        thisMonth
      />
    </div>
  )
}

// Smaller type the more characters the longer headline's whole part has, so "RSD 1,527,375" stays in its column
const headlineSize = (characters: number) =>
  characters <= 9 ? 'text-3xl' : characters <= 12 ? 'text-2xl' : 'text-xl'

// This month's income beside its expenses, every currency converted into the display one (4.13c); with nothing
// converted, the display currency's own accounts, as the balance widget falls back
function MonthCard({ workspaceId, currency }: { workspaceId: string; currency: string }) {
  const { t } = useTranslation()
  const { cashflow } = useYearOfMonths(workspaceId, currency)
  // The year's last bucket is this month's: the request ends today
  const month = cashflow.data?.buckets.at(-1)
  const unavailable = !!month && (nothingConverted(month.income) || nothingConverted(month.expense))
  const figureOf = (amounts: CurrencyAmounts) =>
    unavailable ? amountIn(amounts, currency) : amounts.converted?.total
  const income = month && figureOf(month.income)
  const expense = month && figureOf(month.expense)
  const size = headlineSize(
    Math.max(
      ...[income, expense].map((amount) =>
        amount === undefined ? 0 : splitMoney(amount, currency).whole.length,
      ),
    ),
  )

  return (
    <section
      aria-label={t('totals.month')}
      className="relative flex flex-col gap-4 rounded-2xl border bg-card px-4 py-3"
    >
      {/* The month named once, at the end of the sides' label line: the expenses' side by side, the income's stacked */}
      <h2 className="absolute top-3 right-4 text-caption text-xs text-muted-foreground">
        {month
          ? t('totals.monthOfYear', { month: formatMonth(month.start), year: month.start.slice(0, 4) })
          : t('totals.month')}
      </h2>
      <div className="grid gap-6 sm:grid-cols-2">
        <MonthSide workspaceId={workspaceId} side="income" amount={income} currency={currency} size={size} />
        <MonthSide
          workspaceId={workspaceId}
          side="expense"
          amount={expense}
          currency={currency}
          size={size}
        />
      </div>
      {/* The lists below cover the same days, so a currency they leave out is left out of these two as well */}
      {month && (
        <div className="flex flex-col gap-1">
          <ConvertedScope figures={[month.income, month.expense]} currency={currency} />
          <CoverageNote
            missing={uncoveredIn(month.income, month.expense)}
            unavailable={unavailable}
            currency={currency}
          />
        </div>
      )}
      <Link
        to={`/w/${workspaceId}/statistics/categories`}
        className="mt-auto flex min-h-11 items-center self-start border-t pt-2 text-caption font-bold md:min-h-9"
      >
        {t('totals.allCategories')}
      </Link>
    </section>
  )
}

// The workspace's headline figures: the balance widget and this month's card side by side; on a phone, stacked
export function TotalsTiles({
  workspace,
  display,
  onPick,
}: {
  workspace: Workspace
  display: string
  onPick: (currency: string) => void
}) {
  const { t } = useTranslation()
  return (
    <section
      aria-label={t('totals.label')}
      className="grid items-start gap-2 sm:gap-4 lg:grid-cols-2 lg:items-stretch"
    >
      <BalanceWidget workspace={workspace} display={display} onPick={onPick} />
      <MonthCard workspaceId={workspace.id} currency={display} />
    </section>
  )
}
