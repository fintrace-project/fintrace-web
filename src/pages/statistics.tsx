import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, NavLink, Outlet, useLocation, useParams } from 'react-router'
import { PageHeader } from '@/components/page-header'
import { Pending } from '@/components/panel'
import { StatisticsFilters } from '@/components/statistics-filters'
import { isoDate } from '@/core/dates'
import { fromChartsQuery, oldStatisticsTab } from '@/core/statistics-filters'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'
import { cn } from '@/lib/utils'

const TABS = [
  { path: 'summary', label: 'statistics.tabs.summary' },
  { path: 'categories', label: 'statistics.tabs.categories' },
  { path: 'cash-flow', label: 'statistics.tabs.cashFlow' },
  { path: 'accounts', label: 'statistics.tabs.accounts' },
  { path: 'habits', label: 'statistics.tabs.habits' },
] as const

// One page over every statistic (4.23): each tab is a route of its own, and a tab's link carries the query string,
// so the period, accounts and currency picked follow the reader from tab to tab
export function StatisticsLayout() {
  const { t } = useTranslation()
  const { pathname, search } = useLocation()
  const { ready } = useStatisticsFilters()
  const strip = useRef<HTMLElement>(null)

  // On a phone the tab shown may sit past the edge: centre it in the strip, scrolling the strip alone, never the page
  useEffect(() => {
    const nav = strip.current
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (nav && active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2
  }, [pathname])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('sections.statistics')} />
      <StatisticsFilters />
      {/* Five tabs outgrow a phone: the strip is swiped sideways, its scrollbar hidden as a native tab strip's is */}
      <nav
        ref={strip}
        aria-label={t('statistics.tabs.label')}
        // The hairline is an inset shadow the active underline covers: a border would need the tabs pulled 1 px over
        // it, and with overflow-x the strip would then scroll vertically by that pixel
        className="relative -mx-4 flex overflow-x-auto px-4 shadow-[inset_0_-1px_0_var(--color-border)] [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {TABS.map((tab) => (
          <NavLink
            key={tab.path}
            to={{ pathname: tab.path, search }}
            className={({ isActive }) =>
              cn(
                'flex min-h-11 shrink-0 items-center border-b-3 px-3 text-sm whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset',
                isActive
                  ? 'border-(--ws) font-bold text-foreground'
                  : 'border-transparent font-semibold text-muted-foreground hover:text-foreground',
              )
            }
          >
            {t(tab.label)}
          </NavLink>
        ))}
      </nav>
      {/* A tab asks for its figures once the filters know which currencies the selection holds */}
      {ready ? <Outlet /> : <Pending>{t('common.loading')}</Pending>}
    </div>
  )
}

// `/statistics` itself: Summary, or Categories for an old address of the breakdown it used to be. Rendered rather than
// a loader's redirect, which would overtake the shell's sign-in check (router.tsx), and keeping the query, which
// carries the filters.
export function ToStatisticsTab() {
  const { workspaceId } = useParams()
  const { search } = useLocation()
  return (
    <Navigate to={{ pathname: `/w/${workspaceId}/statistics/${oldStatisticsTab(search)}`, search }} replace />
  )
}

// The old Charts page, now the Summary tab: its query translated, so a bookmark shows what it showed
export function FromCharts() {
  const { workspaceId } = useParams()
  const { search } = useLocation()
  const [today] = useState(() => isoDate(new Date()))
  return (
    <Navigate
      to={{ pathname: `/w/${workspaceId}/statistics/summary`, search: fromChartsQuery(search, today) }}
      replace
    />
  )
}
