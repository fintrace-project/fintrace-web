import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatMonth, formatMonthYear } from '@/core/format'
import { shiftMonth, switchPeriodKind, type Period } from '@/core/periods'
import { useCashflowYears } from '@/hooks/use-cashflow'
import { accentOf } from '@/lib/accent'
import { cn } from '@/lib/utils'

const chip = (active: boolean) =>
  cn(
    'flex min-h-11 items-center justify-center rounded-lg px-3 text-sm font-bold transition-colors md:min-h-9',
    active ? 'bg-card shadow-xs' : 'text-muted-foreground hover:text-foreground',
  )

// A row of pressed-or-not buttons on a muted track, the period stepper's look
export function Chips({
  label,
  options,
  value,
  onPick,
}: {
  label: string
  options: { value: string; label: string }[]
  value: string
  onPick: (value: string) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-xl bg-muted/60 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onPick(option.value)}
          className={cn('flex-1 whitespace-nowrap', chip(option.value === value))}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']

const choice =
  'flex min-h-11 items-center justify-center rounded-lg text-sm font-bold transition-colors disabled:opacity-40 md:min-h-9'

// The label's dropdown picks within the kind the switch chose: while a month is shown, a year stepped from the first
// with operations to this one and its twelve months, those after this one disabled; while a year is, every year
// from the first with operations to this one. Portalled out of the page, so it sets the workspace's colour itself.
function PeriodDropdown({
  workspaceId,
  period,
  month,
  today,
  onPick,
  children,
}: {
  workspaceId: string
  period: Period
  // The month the label shows; this one while a year or all time is chosen
  month: string
  today: string
  onPick: (period: Period) => void
  children: ReactNode
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [year, setYear] = useState(Number(month.slice(0, 4)))
  const pick = (next: Period) => {
    onPick(next)
    setOpen(false)
  }
  const thisYear = Number(today.slice(0, 4))
  const firstYear = useCashflowYears(workspaceId).years?.at(-1) ?? thisYear
  const current = today.slice(0, 7)
  const shownYear = period.kind === 'year' ? Number(period.year) : undefined
  const years = Array.from(
    { length: thisYear - Math.min(firstYear, shownYear ?? thisYear) + 1 },
    (_, i) => thisYear - i,
  ).reverse()

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // Each opening starts on the month shown, not where the last one was left
        if (next) setYear(Number(month.slice(0, 4)))
        setOpen(next)
      }}
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="center" style={accentOf(workspaceId)} className="w-64 gap-2 p-2">
        {shownYear === undefined ? (
          <>
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label={t('statistics.previousYear')}
                disabled={year <= Math.min(firstYear, Number(month.slice(0, 4)))}
                onClick={() => setYear(year - 1)}
                className={cn(chip(false), 'px-2 disabled:opacity-40')}
              >
                <ChevronLeft aria-hidden className="size-4" />
              </button>
              <span className="text-sm font-bold">{year}</span>
              <button
                type="button"
                aria-label={t('statistics.nextYear')}
                disabled={year >= thisYear}
                onClick={() => setYear(year + 1)}
                className={cn(chip(false), 'px-2 disabled:opacity-40')}
              >
                <ChevronRight aria-hidden className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {MONTHS.map((mm) => {
                const value = `${year}-${mm}`
                const chosen = period.kind === 'month' && value === period.month
                return (
                  <button
                    key={mm}
                    type="button"
                    aria-label={formatMonthYear(`${value}-01`)}
                    aria-pressed={chosen}
                    disabled={value > current}
                    onClick={() => pick({ kind: 'month', month: value })}
                    className={cn(choice, chosen ? 'bg-(--ws) text-white' : 'hover:bg-muted')}
                  >
                    {formatMonth(`${value}-01`)}
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <div className="grid grid-cols-3 gap-1">
            {years.map((value) => {
              const chosen = value === shownYear
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => pick({ kind: 'year', year: String(value) })}
                  className={cn(choice, chosen ? 'bg-(--ws) text-white' : 'hover:bg-muted')}
                >
                  {value}
                </button>
              )
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

// Month · Year · All time, then ‹ November 2026 › stepping the month or the year shown, never past this one, its
// label opening a month and year dropdown; all time has nothing to step, so the stepper stays, disabled
export function PeriodPicker({
  workspaceId,
  period,
  today,
  onPick,
}: {
  workspaceId: string
  period: Period
  today: string
  onPick: (period: Period) => void
}) {
  const { t } = useTranslation()
  const current = today.slice(0, 7)
  const thisYear = today.slice(0, 4)
  const all = period.kind === 'all'
  const month = period.kind === 'month' ? period.month : current
  // While a year is shown the arrows step a year; while a month is, ‹ › a month and « » twelve
  const year = period.kind === 'year' ? Number(period.year) : undefined
  const step = (months: number, years: number) =>
    onPick(
      year === undefined
        ? { kind: 'month', month: shiftMonth(month, months) }
        : { kind: 'year', year: String(year + years) },
    )
  const atEnd = (months: number) =>
    year === undefined ? shiftMonth(month, months) > current : String(year) >= thisYear
  const label = all ? t('statistics.allTime') : year === undefined ? undefined : String(year)

  const arrow =
    'flex min-h-11 items-center justify-center px-0.5 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40 md:min-h-9'
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <Chips
        label={t('statistics.periodKind')}
        options={[
          { value: 'month', label: t('statistics.month') },
          { value: 'year', label: t('statistics.year') },
          { value: 'all', label: t('statistics.allTime') },
        ]}
        value={period.kind}
        onPick={(kind) => onPick(switchPeriodKind(period, kind as Period['kind'], today))}
      />
      <div
        role="group"
        aria-label={t('statistics.period')}
        className={cn('flex gap-1 rounded-xl bg-muted/60 p-1', all && 'opacity-50')}
      >
        <div className="flex rounded-lg px-1">
          {year === undefined && (
            <button
              type="button"
              aria-label={t('statistics.previousYear')}
              disabled={all}
              onClick={() => step(-12, -1)}
              className={arrow}
            >
              <ChevronsLeft aria-hidden className="size-4" />
            </button>
          )}
          <button
            type="button"
            aria-label={t(year === undefined ? 'statistics.previousMonth' : 'statistics.previousYear')}
            disabled={all}
            onClick={() => step(-1, -1)}
            className={arrow}
          >
            <ChevronLeft aria-hidden className="size-4" />
          </button>
        </div>
        <PeriodDropdown workspaceId={workspaceId} period={period} month={month} today={today} onPick={onPick}>
          <button
            type="button"
            aria-label={
              year === undefined
                ? t('statistics.pickMonth', { month: formatMonthYear(`${month}-01`) })
                : t('statistics.pickYear', { year })
            }
            disabled={all}
            className={cn(chip(!all), 'min-w-0 flex-1 px-1 whitespace-nowrap sm:min-w-36 sm:px-3')}
          >
            {label ?? formatMonthYear(`${month}-01`)}
          </button>
        </PeriodDropdown>
        <div className="flex rounded-lg px-1">
          <button
            type="button"
            aria-label={t(year === undefined ? 'statistics.nextMonth' : 'statistics.nextYear')}
            disabled={all || atEnd(1)}
            onClick={() => step(1, 1)}
            className={arrow}
          >
            <ChevronRight aria-hidden className="size-4" />
          </button>
          {year === undefined && (
            <button
              type="button"
              aria-label={t('statistics.nextYear')}
              disabled={all || atEnd(12)}
              onClick={() => step(12, 1)}
              className={arrow}
            >
              <ChevronsRight aria-hidden className="size-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
