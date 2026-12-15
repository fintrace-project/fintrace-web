import { useEffect, useMemo, useRef, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { ConvertedScope } from '@/components/converted-scope'
import { ChartCoverageNote } from '@/components/coverage-note'
import { LoadError } from '@/components/load-error'
import { Panel, Pending } from '@/components/panel'
import type { CurrencyAmount, ConvertedAmount } from '@/core/api'
import { seriesFigures } from '@/core/charts/windows'
import { YearChart } from '@/core/charts/year-chart'
import {
  historyOf,
  spanOf,
  yearBarsOf,
  yearsHeadline,
  type YearBar,
  type YearFigure,
  type YearSpan,
} from '@/core/charts/years'
import { formatPercent, formatSignedPercent, formatSignedWholeMoney, formatWholeMoney } from '@/core/format'
import { useBalanceSeries } from '@/hooks/use-balance-series'
import { useCashflow } from '@/hooks/use-cashflow'
import { useStatisticsFilters } from '@/hooks/use-statistics-filters'
import { coloursOf } from '@/lib/chart-colours'
import { cn } from '@/lib/utils'

const money = formatWholeMoney
const signedMoney = formatSignedWholeMoney
const toneOf = (amount: number | undefined) =>
  !amount ? undefined : amount > 0 ? 'text-positive' : 'text-negative'

// The balance's change in each calendar year of the whole history, whatever the period picked, over the accounts and
// currency picked; the filter bar's year is the one shown beside the bars, and a bar picked becomes the filter's
// period. Every figure is Core's.
export function BalanceByYear() {
  const { t } = useTranslation()
  const { workspaceId, today, accountIds, all, currency, period, update } = useStatisticsFilters()
  const figure: YearFigure = useMemo(() => ({ all, currency }), [all, currency])
  const series = useBalanceSeries(workspaceId, { granularity: 'YEAR', accountIds, targetCurrency: currency })
  const bars = useMemo(
    () => (series.data ? yearBarsOf(series.data, figure, today) : []),
    [series.data, figure, today],
  )
  const filtered =
    period.kind === 'year' ? period.year : period.kind === 'month' ? period.month.slice(0, 4) : undefined
  // All time, or a year the selection has no bar for, picks no bar: the card then covers the whole history
  const bar = bars.find((each) => each.year === filtered)
  const selected = bar?.year
  const span = bar ? spanOf(bar) : series.data && historyOf(series.data, figure, bars)
  const pick = (year: string) => update({ period: year })

  // On a narrow screen the bars scroll: the year shown is brought into view, centred, rather than left past the edge;
  // with none shown, the latest
  const scroller = useRef<HTMLDivElement>(null)
  const count = bars.length
  const index = selected === undefined ? count - 1 : bars.findIndex((each) => each.year === selected)
  useEffect(() => {
    const box = scroller.current
    if (!box || index < 0 || box.scrollWidth <= box.clientWidth) return
    const column = box.scrollWidth / count
    box.scrollLeft = column * index - (box.clientWidth - column) / 2
  }, [index, count])

  return (
    <Panel title={t('statistics.years.title')} className="min-w-0">
      {series.error ? (
        <LoadError
          title={t('errors.loadSeries')}
          error={series.error}
          onRetry={() => void series.refetch()}
        />
      ) : !series.data ? (
        <Pending>{t('common.loading')}</Pending>
      ) : bars.length === 0 ? (
        <Pending>{t('charts.empty')}</Pending>
      ) : (
        <>
          <Headline
            headline={yearsHeadline(series.data, figure)}
            first={series.data.from.slice(0, 4)}
            currency={currency}
          />
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="flex min-w-0 flex-col gap-2">
              {/* Room under the year-end labels, so a scrollbar drawn over the content never covers them */}
              <div
                ref={scroller}
                className="overflow-x-auto pb-3 [scrollbar-color:color-mix(in_srgb,var(--ws)_35%,transparent)_transparent] [scrollbar-width:thin]"
              >
                {/* Wide enough for each year's figures; past about six years the bars scroll sideways */}
                <div style={{ minWidth: `${bars.length * 5}rem` }}>
                  <YearChartView bars={bars} selected={selected} currency={currency} onSelect={pick} />
                </div>
              </div>
              <YearButtons bars={bars} selected={selected} currency={currency} onSelect={pick} />
              <Legend />
              {all && (
                <div className="flex flex-col gap-1">
                  <ConvertedScope figures={seriesFigures(series.data)} currency={currency} />
                  <ChartCoverageNote figures={seriesFigures(series.data)} />
                </div>
              )}
            </div>
            {span && <YearCard span={span} />}
          </div>
        </>
      )}
    </Panel>
  )
}

// Mounts the year bars; a pick goes up to the panel, which owns the selected year and hands it back
function YearChartView({
  bars,
  selected,
  currency,
  onSelect,
}: {
  bars: YearBar[]
  selected: string | undefined
  currency: string
  onSelect: (year: string) => void
}) {
  const element = useRef<HTMLDivElement>(null)
  const [chart, setChart] = useState<YearChart>()
  // The latest callback, so a new one never re-creates the chart
  const select = useRef(onSelect)
  useEffect(() => {
    select.current = onSelect
  })

  useEffect(() => {
    const host = element.current
    if (!host) return
    let disposed = false
    let created: YearChart | undefined
    void YearChart.load().then((engine) => {
      if (disposed) return
      created = new YearChart(engine, host, coloursOf(host), currency, (year) => select.current(year))
      setChart(created)
    })
    return () => {
      disposed = true
      created?.dispose()
      setChart(undefined)
    }
  }, [currency])

  useEffect(() => {
    chart?.setData(bars, selected)
  }, [chart, bars, selected])

  return <div ref={element} className="h-72 w-full" />
}

function Headline({
  headline,
  first,
  currency,
}: {
  headline: ReturnType<typeof yearsHeadline>
  first: string
  currency: string
}) {
  if (!headline) return null
  const values = {
    total: money(headline.total, currency),
    year: first,
    ...(headline.change !== undefined && { change: signedMoney(headline.change, currency) }),
    ...(headline.changeRatio !== undefined && { percent: formatSignedPercent(headline.changeRatio) }),
  }
  const key =
    headline.change === undefined
      ? 'statistics.years.today'
      : headline.changeRatio === undefined
        ? 'statistics.years.headline'
        : 'statistics.years.headlineRatio'
  return (
    <p className="-mt-2 text-sm text-muted-foreground">
      <Trans
        i18nKey={key}
        values={values}
        components={{
          b: <b className="font-bold text-foreground" />,
          change: <b className={cn('font-bold', toneOf(headline.change))} />,
        }}
      />
    </p>
  )
}

// The bars for a screen reader, which the canvas says nothing to: a button per year, picking it as a tap does
function YearButtons({
  bars,
  selected,
  currency,
  onSelect,
}: {
  bars: YearBar[]
  selected: string | undefined
  currency: string
  onSelect: (year: string) => void
}) {
  const { t } = useTranslation()
  return (
    // Hidden to the eye until a key reaches one: a keyboard user then sees where focus is, as chips under the bars
    <div
      role="group"
      aria-label={t('statistics.years.pick')}
      className="sr-only focus-within:not-sr-only focus-within:flex focus-within:flex-wrap focus-within:gap-2"
    >
      {bars.map((bar) => {
        const year = bar.year
        const end = money(bar.end, currency)
        return (
          <button
            key={bar.year}
            type="button"
            aria-pressed={bar.year === selected}
            onClick={() => onSelect(bar.year)}
            className="min-h-11 rounded-full border px-3 text-xs font-semibold aria-pressed:border-(--ws) md:min-h-9"
          >
            {bar.change === undefined
              ? t('statistics.years.noChange', { year, end })
              : t('statistics.years.yearButton', { year, change: signedMoney(bar.change, currency), end })}
          </button>
        )
      })}
    </div>
  )
}

function Legend() {
  const { t } = useTranslation()
  const keys = [
    { label: t('statistics.years.grew'), swatch: 'bg-positive' },
    { label: t('statistics.years.fell'), swatch: 'bg-negative' },
    {
      label: t('statistics.years.toDate'),
      swatch:
        'bg-[repeating-linear-gradient(45deg,var(--positive)_0_2px,transparent_2px_5px)] border border-positive',
    },
  ]
  return (
    <ul aria-hidden className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted-foreground">
      {keys.map((key) => (
        <li key={key.label} className="flex items-center gap-1.5">
          <span className={cn('size-2.5 rounded-sm', key.swatch)} />
          {key.label}
        </li>
      ))}
    </ul>
  )
}

// The year picked, or with none the whole history: its change, start and end, and its income and expenses from Core's
// cashflow over the same years — the one account's transfers among them when one is picked, as the tab says
function YearCard({ span }: { span: YearSpan }) {
  const { t } = useTranslation()
  const { workspaceId, today, accountIds, transfers, all, currency } = useStatisticsFilters()
  const from = `${span.firstYear}-01-01`
  const end = `${span.lastYear}-12-31`
  const history = span.firstYear !== span.lastYear
  const heading = history
    ? t('statistics.years.allTime', { year: span.firstYear })
    : t(span.current ? 'statistics.years.soFar' : 'statistics.years.fullYear', { year: span.firstYear })
  // Never before `from`: at New Year Core's today can be a year ahead of the browser's
  const last = end < today ? end : today
  const cashflow = useCashflow(workspaceId, {
    granularity: 'YEAR',
    from,
    to: last < from ? from : last,
    accountIds,
    targetCurrency: currency,
    includeTransfers: transfers,
  })
  // The year before's answer stays as a placeholder while this one loads; under this year's heading it would be wrong
  const totals = cashflow.isPlaceholderData ? undefined : cashflow.data?.totals
  // A converted figure Core could not produce is blank, never a zero
  const of = (amounts: { byCurrency: CurrencyAmount[]; converted?: ConvertedAmount | null }) =>
    all ? amounts.converted?.total : amounts.byCurrency.find((amount) => amount.currency === currency)?.total
  const saved = all ? undefined : totals?.netRatio.find((each) => each.currency === currency)?.ratio

  const rows: { label: string; value: string | undefined; tone?: string }[] = [
    { label: t('statistics.years.income'), value: totals && optional(of(totals.income), currency) },
    { label: t('statistics.years.expenses'), value: totals && optional(of(totals.expense), currency) },
    ...(all
      ? []
      : [
          {
            label: t('statistics.years.saved'),
            value:
              totals &&
              (saved === undefined ? t('statistics.noIncome') : formatPercent(saved).replace('-', '−')),
          },
        ]),
  ]

  return (
    <section aria-label={heading} className="flex flex-col gap-3 rounded-2xl bg-muted/50 px-4 py-3">
      <h3 className="text-xs font-semibold text-muted-foreground">{heading}</h3>
      <div className="flex flex-col gap-1">
        <p className={cn('text-3xl leading-none font-extrabold tracking-tight', toneOf(span.change))}>
          {span.change === undefined ? '—' : signedMoney(span.change, currency)}
        </p>
        {span.changeRatio !== undefined && (
          <p className="text-xs text-muted-foreground">
            {history
              ? t('statistics.years.overHistory', {
                  percent: formatSignedPercent(span.changeRatio),
                  year: span.firstYear,
                })
              : t('statistics.years.overYear', { percent: formatSignedPercent(span.changeRatio) })}
          </p>
        )}
      </div>
      <dl className="flex items-end gap-3 text-sm">
        {span.start !== undefined && (
          <>
            <div className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{t('statistics.years.start')}</dt>
              <dd className="font-bold tabular-nums">{money(span.start, currency)}</dd>
            </div>
            <span aria-hidden className="pb-0.5 text-muted-foreground">
              →
            </span>
          </>
        )}
        <div className="flex flex-col">
          <dt className="text-xs text-muted-foreground">{t('statistics.years.end')}</dt>
          <dd className="font-bold tabular-nums">{money(span.end, currency)}</dd>
        </div>
      </dl>
      {cashflow.error ? (
        <LoadError
          title={t('errors.loadSeries')}
          error={cashflow.error}
          onRetry={() => void cashflow.refetch()}
        />
      ) : (
        <dl className="flex flex-col gap-1.5 border-t pt-3 text-sm">
          {rows.map(({ label, value }) => (
            <div key={label} className="flex items-baseline justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-bold tabular-nums">{value ?? '…'}</dd>
            </div>
          ))}
        </dl>
      )}
      {/* A year with no money moved can still change under All: its currencies converted at a later rate */}
      {all && <p className="text-xs text-muted-foreground">{t('statistics.years.ratesIncluded')}</p>}
    </section>
  )
}

const optional = (amount: number | undefined, currency: string) =>
  amount === undefined ? '—' : money(amount, currency)
