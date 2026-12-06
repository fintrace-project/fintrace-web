import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ExpenseChartView } from '@/components/balance-chart'
import { ConvertedScope } from '@/components/converted-scope'
import { ChartCoverageNote } from '@/components/coverage-note'
import { LoadError } from '@/components/load-error'
import { Panel, Pending } from '@/components/panel'
import { cashflowFigures, cashflowOf, convertedCashflowOf, coverageOf } from '@/core/charts/windows'
import { useYearOfMonths } from '@/hooks/use-cashflow'

// A year of expenses, every currency converted into the display one, one bar a month from this month last year. The chart spans to this
// month's end rather than today, so the current month's bar, drawn mid-month, is never cut.
export function ExpensesPanel({
  workspaceId,
  currency,
  className,
}: {
  workspaceId: string
  currency: string
  className?: string
}) {
  const { t } = useTranslation()
  const { cashflow, window } = useYearOfMonths(workspaceId, currency)
  // With nothing converted the bars fall back to the display currency's own accounts, as the month card does
  const fallback = !!cashflow.data && coverageOf(cashflowFigures(cashflow.data)) === 'none'
  const points = useMemo(
    () =>
      !cashflow.data
        ? []
        : fallback
          ? cashflowOf(cashflow.data, currency)
          : convertedCashflowOf(cashflow.data),
    [cashflow.data, fallback, currency],
  )

  return (
    <Panel
      title={t('overview.expensesByMonth')}
      className={className}
      footer={
        <Link
          to={`/w/${workspaceId}/statistics/summary`}
          className="flex min-h-11 items-center px-1 text-caption font-bold"
        >
          {t('overview.allCharts')}
        </Link>
      }
    >
      {cashflow.error ? (
        <LoadError
          title={t('errors.loadSeries')}
          error={cashflow.error}
          onRetry={() => void cashflow.refetch()}
        />
      ) : !cashflow.data ? (
        <Pending>{t('common.loading')}</Pending>
      ) : points.every((point) => point.expense === 0) ? (
        <Pending>{t('overview.noExpenses')}</Pending>
      ) : (
        <ExpenseChartView currency={currency} points={points} bounds={window} compact className="h-36" />
      )}
      {cashflow.data && (
        <div className="flex flex-col gap-1">
          <ConvertedScope figures={cashflowFigures(cashflow.data)} currency={currency} />
          <ChartCoverageNote figures={cashflowFigures(cashflow.data)} fallback={currency} />
        </div>
      )}
    </Panel>
  )
}
