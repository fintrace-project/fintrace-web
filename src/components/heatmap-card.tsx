import { useMemo, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { HeatmapGrid } from '@/components/heatmap-grid'
import { LoadError } from '@/components/load-error'
import { ChartCoverageNote } from '@/components/coverage-note'
import type { Cashflow, CurrencyAmounts } from '@/core/api'
import { amountIn } from '@/core/category-breakdown'
import type { CashflowPoint } from '@/core/charts/cashflow-chart'
import { cashflowFigures, cashflowOf, convertedCashflowOf, coverageOf } from '@/core/charts/windows'
import { ConvertedScope } from '@/components/converted-scope'
import { convertedOthers } from '@/core/currencies'
import { isoDate } from '@/core/dates'
import {
  formatMoney,
  formatPercent,
  formatShortDate,
  formatShortDay,
  formatSignedPercent,
  formatWeekday,
  splitMoney,
} from '@/core/format'
import {
  heatmapLayout,
  heatmapWindow,
  spendingFacts,
  weekdayRatio,
  type HeatmapMode,
  type HeatmapPeriod,
  type SpendingFacts,
} from '@/core/heatmap'
import { useCashflowYears, useDailyCashflow, useHistoryCashflow } from '@/hooks/use-cashflow'
import { useWeekdays } from '@/hooks/use-weekdays'
import { cn } from '@/lib/utils'

const MODES: HeatmapMode[] = ['SPENDING', 'INCOME', 'NET']
const SHADES = [0.3, 0.5, 0.75, 1]

const money = (amount: number, currency: string) => formatMoney(amount, currency).replace('-', '−')

// A period's figure as the card shows it: converted, or with nothing converted the display currency's own
const figureOf = (amounts: CurrencyAmounts | undefined, currency: string, fallback: boolean) =>
  amounts && (fallback ? amountIn(amounts, currency) : amounts.converted?.total)

// The overview's year of days, GitHub-style (4.20): every figure Core's — the daily buckets and the period's
// totals — and the chips only counted and compared over them. Every currency converted into the display one
// (4.13c); with nothing converted, or with `only`, the display currency's accounts alone. Given a `period`, the
// card follows it and drops its own picker, as on the Statistics page, whose filters also pick the accounts.
export function HeatmapCard({
  workspaceId,
  currency,
  period: shown,
  accountIds,
  only = false,
  title,
}: {
  workspaceId: string
  currency: string
  // 'ALL': the whole history, a row of weeks per calendar year, newest on top
  period?: HeatmapPeriod | 'ALL'
  accountIds?: string[]
  only?: boolean
  // A heading over the card, as a panel has, where the page around it gives none
  title?: string
}) {
  const { t } = useTranslation()
  const [today] = useState(() => isoDate(new Date()))
  const [own, setPeriod] = useState<HeatmapPeriod>('LAST_YEAR')
  const period = shown ?? own
  const whole = period === 'ALL'
  const [mode, setMode] = useState<HeatmapMode>('SPENDING')
  const [picked, setPicked] = useState<string>()

  const history = useHistoryCashflow(workspaceId, today, currency, accountIds, whole)
  const first = history.totals?.from
  const window = useMemo(
    () => (period === 'ALL' ? { from: first ?? today, to: today } : heatmapWindow(period, today)),
    [period, first, today],
  )
  const single = useDailyCashflow(workspaceId, window, currency, accountIds, !whole)
  // A span, such as a month, is drawn in its calendar year's grid, the rest of the year left out
  const spanYear = typeof period === 'object' ? Number(period.from.slice(0, 4)) : undefined
  // Core's totals for the headline and the chips, and the days in one cashflow or a year's each
  const totals = whole ? history.totals : single.data
  const cashflows = useMemo(
    () => (whole ? history.days : single.data && [single.data]),
    [whole, history.days, single.data],
  )
  const error = whole ? history.error : single.error
  const { years } = useCashflowYears(workspaceId)
  const figures = useMemo(() => cashflows?.flatMap(cashflowFigures) ?? [], [cashflows])
  const coverage = coverageOf(figures)
  const fallback = only || coverage === 'none'
  const converted = !only && convertedOthers(figures, currency).length > 0
  // A day with nothing converted has no figure, so its cell stays empty and the facts pass it by
  const days = useMemo(
    () =>
      cashflows?.flatMap((cashflow) =>
        fallback ? cashflowOf(cashflow, currency) : convertedCashflowOf(cashflow),
      ) ?? [],
    [cashflows, fallback, currency],
  )
  // Every grid shaded on the scale of all the days shown
  const grids = useMemo(
    () =>
      period === 'ALL'
        ? history.years.toReversed().map((each) => ({
            year: each,
            layout: heatmapLayout(each, heatmapWindow(each, today), days, mode, today),
          }))
        : spanYear !== undefined
          ? [{ year: undefined, layout: heatmapLayout(spanYear, window, days, mode, today, window) }]
          : [{ year: undefined, layout: heatmapLayout(period, window, days, mode, today) }],
    [period, history.years, window, days, spanYear, mode, today],
  )
  const facts = useMemo(() => spendingFacts(days), [days])

  // A day picked in another period falls back to the newest day of this one
  const selected = picked && picked >= window.from && picked <= window.to ? picked : window.to
  const day = days.find((each) => each.start === selected)
  // Asked once the totals are in, so all time's window starts at the history's first day rather than today
  const weekdays = useWeekdays(workspaceId, window, currency, {
    accountIds,
    day: selected,
    enabled: totals !== undefined,
  })
  const ratio = weekdayRatio(weekdays.data, currency, fallback)

  return (
    <section
      aria-label={title ?? t('heatmap.title')}
      className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-card px-4 py-4 md:px-6 lg:flex-row lg:gap-6"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {title && <h2 className="text-base font-bold">{title}</h2>}
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          {/* The scope sits right under the figure it qualifies, not under the toggle's taller row */}
          <div className="flex flex-col gap-1">
            <Headline cashflow={totals} mode={mode} currency={currency} fallback={fallback} />
            {/* With other currencies converted, the dates and the line that opens on their rates; else the
                display currency's accounts alone */}
            <p className="text-xs text-muted-foreground">
              {converted ? (
                <Trans
                  i18nKey="heatmap.scopeConverted"
                  values={{ from: formatShortDate(window.from), to: formatShortDate(window.to), currency }}
                  components={{ rates: <ConvertedScope figures={figures} currency={currency} /> }}
                />
              ) : (
                t('heatmap.scope', {
                  from: formatShortDate(window.from),
                  to: formatShortDate(window.to),
                  currency,
                })
              )}
            </p>
          </div>
          <ModePicker mode={mode} onPick={setMode} />
        </div>
        {!shown && (
          <PeriodPicker
            years={years}
            period={own}
            onPick={setPeriod}
            className="flex-row overflow-x-auto [scrollbar-width:none] lg:hidden"
          />
        )}

        {error ? (
          <LoadError
            title={t('errors.loadSeries')}
            error={error}
            onRetry={() => (whole ? history.refetch() : void single.refetch())}
          />
        ) : !totals || !cashflows ? (
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : (
          <>
            <Facts cashflow={totals} facts={facts} currency={currency} fallback={fallback} />
            {grids.map(({ year, layout }) => (
              <div key={year ?? 'span'} className="flex flex-col gap-1">
                {year !== undefined && <h3 className="text-xs font-bold text-muted-foreground">{year}</h3>}
                <HeatmapGrid
                  layout={layout}
                  mode={mode}
                  currency={currency}
                  selected={selected}
                  today={today}
                  onSelect={setPicked}
                  label={year === undefined ? undefined : t('heatmap.yearLabel', { year })}
                />
              </div>
            ))}
            <Legend mode={mode} />
            <SelectedDay
              workspaceId={workspaceId}
              date={selected}
              day={day}
              ratio={ratio}
              currency={currency}
            />
            {/* One currency's own figures convert nothing, so leave nothing out */}
            {!only && <ChartCoverageNote figures={figures} fallback={currency} />}
            {/* The count is of operations, not money, so it takes in a currency the figures leave out */}
            {!only && coverage === 'partial' && (
              <p className="-mt-3 text-xs text-muted-foreground">{t('heatmap.countedAll')}</p>
            )}
          </>
        )}
      </div>
      {!shown && (
        <PeriodPicker years={years} period={own} onPick={setPeriod} className="w-36 flex-col max-lg:hidden" />
      )}
    </section>
  )
}

// The period's figure for the mode, from Core's totals
function Headline({
  cashflow,
  mode,
  currency,
  fallback,
}: {
  cashflow?: Cashflow
  mode: HeatmapMode
  currency: string
  fallback: boolean
}) {
  const { t } = useTranslation()
  const totals = cashflow?.totals
  const of = (amounts?: CurrencyAmounts) => figureOf(amounts, currency, fallback)
  const amount = of(mode === 'NET' ? totals?.net : mode === 'INCOME' ? totals?.income : totals?.expense)

  if (amount === undefined) return <p className="text-2xl leading-none font-extrabold">—</p>
  const { whole, fraction } = splitMoney(amount, currency)
  const income = of(totals?.income)
  const expense = of(totals?.expense)
  // Core's share of the period's income spent or kept, per currency and never converted: shown only when the
  // figures are the display currency's alone. A currency with no income has neither (3.6b).
  const ownFigures =
    fallback ||
    [totals?.income, totals?.expense].every((figure) =>
      figure?.byCurrency.every((each) => each.currency === currency),
    )
  // Income is what both ratios are shares of, so it has none
  const ratios = mode === 'NET' ? totals?.netRatio : mode === 'SPENDING' ? totals?.expenseRatio : undefined
  const ratio = ownFigures ? ratios?.find((each) => each.currency === currency)?.ratio : undefined
  const share =
    ratio === undefined
      ? undefined
      : mode === 'SPENDING'
        ? t('heatmap.ofIncome', { percent: formatPercent(ratio) })
        : ratio < 0
          ? t('heatmap.overspent', { percent: formatPercent(-ratio) })
          : t('heatmap.kept', { percent: formatPercent(ratio) })
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      {/* Spending is money out, in the expense colour; income and net take their sign's, and none at zero */}
      <p
        className={cn(
          'text-2xl leading-none font-extrabold tracking-tight',
          mode === 'SPENDING' || amount < 0 ? 'text-negative' : amount > 0 && 'text-positive',
        )}
      >
        <span className="sr-only">{t(`heatmap.figureLabel.${mode}`)} </span>
        {whole}
        <span className="text-lg opacity-60">{fraction}</span>
        <span className="ml-1.5 text-base font-bold text-muted-foreground" aria-hidden>
          {t(`heatmap.figure.${mode}`)}
        </span>
      </p>
      {/* What the net is the difference of, both Core's totals, signed by their side as the feeds sign them */}
      {mode === 'NET' && income !== undefined && expense !== undefined && (
        <p className="text-sm font-bold whitespace-nowrap">
          <span className="text-positive">
            <span className="sr-only">{t('heatmap.dayIncome')} </span>+{money(income, currency)}
          </span>
          <span className="mx-1.5 text-muted-foreground" aria-hidden>
            ·
          </span>
          <span className="text-negative">
            <span className="sr-only">{t('heatmap.daySpent')} </span>−{money(expense, currency)}
          </span>
        </p>
      )}
      {share && <p className="text-sm font-bold whitespace-nowrap text-muted-foreground">{share}</p>}
    </div>
  )
}

function ModePicker({ mode, onPick }: { mode: HeatmapMode; onPick: (mode: HeatmapMode) => void }) {
  const { t } = useTranslation()
  return (
    <div
      role="group"
      aria-label={t('heatmap.mode')}
      // The card's width on a phone, its buttons sharing it; beside the headline from md
      className="flex gap-1 rounded-xl bg-muted/60 p-1 md:self-start"
    >
      {MODES.map((each) => (
        <button
          key={each}
          type="button"
          aria-pressed={each === mode}
          onClick={() => onPick(each)}
          className={cn(
            'min-h-11 flex-1 rounded-lg px-3 text-sm font-bold whitespace-nowrap transition-colors md:min-h-9 md:flex-none',
            each === mode ? 'bg-card shadow-xs' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t(`heatmap.modes.${each}`)}
        </button>
      ))}
    </div>
  )
}

// "Last 12 months", then each year holding an operation, newest first
function PeriodPicker({
  years,
  period,
  onPick,
  className,
}: {
  years: number[] | undefined
  period: HeatmapPeriod
  onPick: (period: HeatmapPeriod) => void
  className?: string
}) {
  const { t } = useTranslation()
  const periods: ('LAST_YEAR' | number)[] = ['LAST_YEAR', ...(years ?? [])]
  return (
    <div role="group" aria-label={t('heatmap.period')} className={cn('flex shrink-0 gap-1', className)}>
      {periods.map((each) => (
        <button
          key={each}
          type="button"
          aria-pressed={each === period}
          onClick={() => onPick(each)}
          className={cn(
            'min-h-11 shrink-0 rounded-xl px-4 text-left text-sm font-bold whitespace-nowrap transition-colors md:min-h-10',
            each === period ? 'bg-(--ws) text-white' : 'text-muted-foreground hover:bg-muted',
          )}
        >
          {each === 'LAST_YEAR' ? t('heatmap.lastYear') : each}
        </button>
      ))}
    </div>
  )
}

function Facts({
  cashflow,
  facts,
  currency,
  fallback,
}: {
  cashflow: Cashflow
  facts: SpendingFacts
  currency: string
  fallback: boolean
}) {
  const { t } = useTranslation()
  const perDay = figureOf(cashflow.totals.perDay.expense, currency, fallback)
  const chips: [string, string][] = [
    [t('heatmap.avgPerDay'), perDay === undefined ? '—' : money(perDay, currency)],
    [t('heatmap.noSpendDays'), t('heatmap.days', { count: facts.noSpendDays })],
    [t('heatmap.longestStreak'), t('heatmap.days', { count: facts.longestNoSpendStreak })],
    [
      t('heatmap.biggestDay'),
      facts.biggestDay
        ? t('heatmap.biggest', {
            amount: money(facts.biggestDay.expense, currency),
            date: formatShortDate(facts.biggestDay.start),
          })
        : '—',
    ],
  ]
  return (
    <dl className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:flex sm:flex-wrap">
      {chips.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-0.5 rounded-xl bg-muted/60 px-3 py-2">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="text-sm font-extrabold sm:whitespace-nowrap">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

const value = 'text-base leading-tight md:text-sm'

function SelectedDay({
  workspaceId,
  date,
  day,
  ratio,
  currency,
}: {
  workspaceId: string
  date: string
  day?: CashflowPoint
  // Core's: the day's spending over its weekday's average
  ratio?: number
  currency: string
}) {
  const { t } = useTranslation()
  // Spending under the average is good news, so green, and over it red
  const comparison = (() => {
    // A day with nothing spent says so in its figures already
    if (ratio === undefined || ratio === 0) return undefined
    const weekday = formatWeekday(date)
    const percent = formatSignedPercent(ratio - 1)
    // A difference that rounds to no percent reads as the average itself
    if (percent === formatSignedPercent(0)) return t('heatmap.atAverage', { weekday })
    return (
      <Trans
        i18nKey="heatmap.againstAverage"
        values={{ percent, weekday }}
        components={{ change: <b className={ratio < 1 ? 'text-positive' : 'text-negative'} /> }}
      />
    )
  })()

  // A phone: the date with the income and the spending beside it, then the day's operations counted with the link.
  // From md, one line, the count and the link at its end.
  return (
    <div
      aria-live="polite"
      className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-xl bg-muted/60 px-4 py-2.5 text-sm whitespace-nowrap md:flex md:gap-x-6 md:py-1"
    >
      {/* One row on a phone, the amounts wrapping under the date only where they do not fit; from md its pieces
          take their places in the line */}
      <span className="col-span-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 md:contents">
        <span className="font-extrabold">
          <span className="sr-only">{t('heatmap.selectedDay')} </span>
          {formatShortDay(date)}
        </span>
        {/* Signed and coloured by their side, as the feeds and the net flow show them, a zero muted but shown; the
            labels are read only. The spending's comparison with its weekday follows it, wrapping under on a phone
            where the line runs out. */}
        {day && (
          <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1 md:gap-x-6">
            <b className={cn(value, day.income ? 'text-positive' : 'text-muted-foreground')}>
              <span className="sr-only">{t('heatmap.dayIncome')} </span>+{money(day.income, currency)}
            </b>
            <span className="flex items-baseline gap-x-3">
              <b className={cn(value, day.expense ? 'text-negative' : 'text-muted-foreground')}>
                <span className="sr-only">{t('heatmap.daySpent')} </span>−{money(day.expense, currency)}
              </b>
              {comparison && <span className="text-muted-foreground">{comparison}</span>}
            </span>
          </span>
        )}
      </span>
      {/* The day's operations counted beside the feed that lists them: the last row on a phone, the end of the first
          line from md */}
      <span className="order-last col-span-2 flex items-center gap-4 justify-self-end md:order-1 md:ml-auto">
        {day && (
          // Every operation of the day, income included
          <span className="text-muted-foreground">{t('heatmap.transactions', { count: day.count })}</span>
        )}
        {/* A full touch target that adds no height to its row */}
        <Link
          to={`/w/${workspaceId}/operations?day=${date}`}
          className="-my-3 flex min-h-11 items-center font-bold md:my-0 md:min-h-9"
        >
          {t('heatmap.openInFeed')}
        </Link>
      </span>
    </div>
  )
}

// The shades from none to most; net runs from most spent through nothing to most received
function Legend({ mode }: { mode: HeatmapMode }) {
  const { t } = useTranslation()
  const swatch = (key: string, colour: string, opacity = 1) => (
    <span key={key} className="size-3 rounded-[3px]" style={{ background: colour, opacity }} />
  )
  const muted = swatch('0', 'var(--muted)')
  const scale =
    mode === 'NET'
      ? [
          ...[...SHADES].reverse().map((o) => swatch(`-${o}`, 'var(--negative)', o)),
          muted,
          ...SHADES.map((o) => swatch(`+${o}`, 'var(--positive)', o)),
        ]
      : [
          muted,
          ...SHADES.map((o) => swatch(`${o}`, mode === 'INCOME' ? 'var(--positive)' : 'var(--negative)', o)),
        ]
  return (
    <div aria-hidden className="-mt-2 flex items-center gap-1 self-end text-xs text-muted-foreground">
      <span className="mr-1">{t(mode === 'NET' ? 'heatmap.out' : 'heatmap.less')}</span>
      {scale}
      <span className="ml-1">{t(mode === 'NET' ? 'heatmap.in' : 'heatmap.more')}</span>
    </div>
  )
}
