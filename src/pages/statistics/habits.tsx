import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { HeatmapCard } from '@/components/heatmap-card'
import { WeekdaysCard } from '@/components/weekdays-card'
import { bucketEnd, type DateWindow } from '@/core/charts/windows'
import type { HeatmapPeriod } from '@/core/heatmap'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'

// The Statistics page's Habits tab: the overview's heatmap over the filter bar's period, accounts and currency — a
// month's days, a calendar year's, or for all time every year's, a row each — and under it the spending by weekday
// over the same period. Recurring payments wait for Core (4.23's follow-ups).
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
  // The same period for the weekdays, Core stopping it at today; all time left to Core to start
  const window = useMemo<DateWindow | undefined>(
    () =>
      typeof shown === 'number'
        ? { from: `${shown}-01-01`, to: `${shown}-12-31` }
        : typeof shown === 'object'
          ? shown
          : undefined,
    [shown],
  )

  return (
    <div className="flex flex-col gap-4">
      <HeatmapCard
        workspaceId={workspaceId}
        currency={currency}
        period={shown}
        accountIds={accountIds}
        only={!all}
        title={t('statistics.habits.spendingDays')}
      />
      {/* Seven bars read well at half the page; the other half is free for the next panel */}
      <div className="md:w-1/2">
        <WeekdaysCard
          workspaceId={workspaceId}
          window={window}
          currency={currency}
          accountIds={accountIds}
          only={!all}
        />
      </div>
    </div>
  )
}
