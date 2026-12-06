import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { HeatmapCard } from '@/components/heatmap-card'
import { bucketEnd } from '@/core/charts/windows'
import type { HeatmapPeriod } from '@/core/heatmap'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'

// The Statistics page's Habits tab: the overview's heatmap over the filter bar's period, accounts and currency — a
// month's days, a calendar year's, or for all time every year's, a row each. The spending by weekday comes with 3.16's
// web half; recurring payments wait for Core (4.23's follow-ups).
export function HabitsTab() {
  const { t } = useTranslation()
  const { workspaceId, period, accountIds, all, currency } = useStatisticsFilters()
  const year = period.kind === 'year' ? Number(period.year) : undefined
  const month = period.kind === 'month' ? period.month : undefined
  // Keyed on primitives: the filters hand out a new period object every render. A month runs to its last day, the
  // days still to come outlined, as a year's do.
  const shown = useMemo<HeatmapPeriod | 'ALL'>(
    () => year ?? (month ? { from: `${month}-01`, to: bucketEnd(`${month}-01`, 'MONTH') } : 'ALL'),
    [year, month],
  )

  return (
    <HeatmapCard
      workspaceId={workspaceId}
      currency={currency}
      period={shown}
      accountIds={accountIds}
      only={!all}
      title={t('statistics.habits.spendingDays')}
    />
  )
}
