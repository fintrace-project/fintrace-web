import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { BalanceChartView } from '@/components/balance-chart'
import { ChangeLine } from '@/components/change-chip'
import { ConvertedScope } from '@/components/converted-scope'
import { ChartCoverageNote } from '@/components/coverage-note'
import { Panel, Pending } from '@/components/panel'
import { LoadError } from '@/components/load-error'
import { PresetPicker } from '@/components/preset-picker'
import { amountIn } from '@/core/category-breakdown'
import {
  convertedLineOf,
  coverageOf,
  granularityFor,
  lineOf,
  presetWindow,
  seriesFigures,
  type Preset,
} from '@/core/charts/windows'
import { addDays, isoDate } from '@/core/dates'
import { splitMoney } from '@/core/format'
import { useCurrencyTotals } from '@/hooks/use-accounts'
import { useBalanceChange } from '@/hooks/use-balance-change'
import { useBalanceSeries } from '@/hooks/use-balance-series'

// The overview's glance at the balance, every currency converted into the display one the balance widget picks
// (4.13c): today's figure, a span to look back over, the line across it. The Charts page picks any calendar period.
export function BalancePanel({ workspaceId, currency }: { workspaceId: string; currency: string }) {
  const { t } = useTranslation()
  const [today] = useState(() => isoDate(new Date()))
  const [preset, setPreset] = useState<Preset>('1Y')

  // The monthly whole history fixes where "All" begins; until it arrives a year back stands in
  const history = useBalanceSeries(workspaceId, { granularity: 'MONTH' })
  const span =
    history.data && history.data.buckets.length > 0
      ? { from: history.data.from, to: today }
      : { from: addDays(today, -365), to: today }
  const window = presetWindow(preset, span)
  const series = useBalanceSeries(workspaceId, {
    granularity: granularityFor(window),
    from: window.from,
    to: window.to,
    targetCurrency: currency,
  })
  // With nothing converted the line falls back to the display currency's own accounts, as the headline does
  const fallback = !!series.data && coverageOf(seriesFigures(series.data)) === 'none'
  const points = useMemo(
    () =>
      !series.data
        ? []
        : fallback
          ? lineOf(series.data, currency, today)
          : convertedLineOf(series.data, today),
    [series.data, fallback, currency, today],
  )

  // The balance widget's own request, so the two headlines are one figure. The widget keeps the last target's
  // answer while a new one loads; converted into another currency, it is not this one's figure.
  const totals = useCurrencyTotals(workspaceId, currency).data
  const converted = totals?.converted
  const total = !totals
    ? undefined
    : converted
      ? converted.currency === currency
        ? converted.total
        : undefined
      : amountIn(totals, currency)
  // "All", or a span the history is shorter than: its start is the first month's, not a day with a balance
  const wholeHistory = !!history.data?.buckets.length && window.from === span.from
  const change = useBalanceChange(workspaceId, currency, window, {
    wholeHistory,
    enabled: !history.isPending,
    headline: total === undefined ? undefined : totals,
  })
  const figure = total === undefined ? undefined : splitMoney(total, currency)

  return (
    <Panel
      title={t('overview.balance')}
      action={
        <Link
          to={`/w/${workspaceId}/statistics/summary`}
          className="-my-3 flex min-h-11 items-center px-1 text-caption font-bold whitespace-nowrap"
        >
          {t('overview.allCharts')}
        </Link>
      }
    >
      <div className="-mt-2 flex flex-col gap-1">
        <p className="text-3xl leading-none font-extrabold tracking-tight">
          {figure ? (
            <>
              {figure.whole}
              <span className="text-xl text-muted-foreground">{figure.fraction}</span>
            </>
          ) : (
            <span aria-hidden className="text-muted-foreground/40">
              —
            </span>
          )}
        </p>
        {change !== null && (
          <ChangeLine
            change={change}
            currency={currency}
            start={wholeHistory ? { month: window.from } : { day: window.from }}
          />
        )}
      </div>

      {series.error ? (
        <LoadError
          title={t('errors.loadSeries')}
          error={series.error}
          onRetry={() => void series.refetch()}
        />
      ) : !series.data ? (
        <Pending>{t('common.loading')}</Pending>
      ) : points.length === 0 ? (
        <Pending>{t('charts.empty')}</Pending>
      ) : (
        <BalanceChartView currency={currency} points={points} compact className="h-36" />
      )}
      {series.data && (
        <div className="flex flex-col gap-1">
          <ConvertedScope figures={seriesFigures(series.data)} currency={currency} />
          <ChartCoverageNote figures={seriesFigures(series.data)} fallback={currency} />
        </div>
      )}

      <PresetPicker history={span} window={window} onPick={(_, picked) => setPreset(picked)} small />
    </Panel>
  )
}
