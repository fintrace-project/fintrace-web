import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { formatMonth, formatMonthYear, formatShortMonthYear } from '@/core/format'
import { shiftMonth, type Period } from '@/core/periods'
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
          className={cn('flex-1', chip(option.value === value))}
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

// The month label's dropdown: a year stepped from the first with operations to this one, its twelve months —
// those after this one disabled — and the whole year. Portalled out of the page, so it sets the workspace's
// colour itself.
function MonthPicker({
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
  const wholeYear = period.kind === 'year' && period.year === String(year)
  const thisYear = Number(today.slice(0, 4))
  const firstYear = useCashflowYears(workspaceId).years?.at(-1) ?? thisYear
  const current = today.slice(0, 7)

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // Each opening starts on the period shown, not where the last one was left
        if (next) setYear(Number(period.kind === 'year' ? period.year : month.slice(0, 4)))
        setOpen(next)
      }}
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="center" style={accentOf(workspaceId)} className="w-64 gap-2 p-2">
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
        <button
          type="button"
          aria-pressed={wholeYear}
          onClick={() => pick({ kind: 'year', year: String(year) })}
          className={cn(choice, 'mt-1', wholeYear ? 'bg-(--ws) text-white' : 'bg-muted/60 hover:bg-muted')}
        >
          {t('statistics.wholeYear', { year })}
        </button>
      </PopoverContent>
    </Popover>
  )
}

// ‹ November 2026 › stepping a calendar month, never past this one, the label opening a month and year dropdown;
// then this year and all time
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
  const month = period.kind === 'month' ? period.month : current
  // While a year is shown, every arrow steps a year; otherwise ‹ › a month and « » twelve
  const year = period.kind === 'year' ? Number(period.year) : undefined
  const step = (months: number, years: number) =>
    onPick(
      year === undefined
        ? { kind: 'month', month: shiftMonth(month, months) }
        : { kind: 'year', year: String(year + years) },
    )
  const atEnd = (months: number) =>
    year === undefined ? shiftMonth(month, months) > current : String(year) >= thisYear
  const label = year === undefined ? undefined : String(year)

  // One track on every width: on a phone the month is "Nov 2026" and takes what the rest leave, so it fits a
  // 360 px screen
  const fit = 'px-2 whitespace-nowrap sm:px-3'
  const stepper = 'flex rounded-lg px-1'
  const arrow =
    'flex min-h-11 items-center justify-center px-0.5 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40 md:min-h-9'
  return (
    <div role="group" aria-label={t('statistics.period')} className="flex gap-1 rounded-xl bg-muted/60 p-1">
      {/* Each pair one stepper: a year at a time, then a month */}
      <div className={stepper}>
        <button
          type="button"
          aria-label={t('statistics.previousYear')}
          onClick={() => step(-12, -1)}
          className={arrow}
        >
          <ChevronsLeft aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          aria-label={t(year === undefined ? 'statistics.previousMonth' : 'statistics.previousYear')}
          onClick={() => step(-1, -1)}
          className={arrow}
        >
          <ChevronLeft aria-hidden className="size-4" />
        </button>
      </div>
      <MonthPicker workspaceId={workspaceId} period={period} month={month} today={today} onPick={onPick}>
        <button
          type="button"
          aria-label={t('statistics.pickMonth', { month: label ?? formatMonthYear(`${month}-01`) })}
          // A past year is shown here, pressed; this year is the chip's
          className={cn(
            chip(period.kind === 'month' || (label !== undefined && label !== thisYear)),
            fit,
            'min-w-0 flex-1 px-1 sm:min-w-36',
          )}
        >
          <span className="sm:hidden">{label ?? formatShortMonthYear(`${month}-01`)}</span>
          <span className="hidden sm:inline">{label ?? formatMonthYear(`${month}-01`)}</span>
        </button>
      </MonthPicker>
      <div className={stepper}>
        <button
          type="button"
          aria-label={t(year === undefined ? 'statistics.nextMonth' : 'statistics.nextYear')}
          disabled={atEnd(1)}
          onClick={() => step(1, 1)}
          className={arrow}
        >
          <ChevronRight aria-hidden className="size-4" />
        </button>
        <button
          type="button"
          aria-label={t('statistics.nextYear')}
          disabled={atEnd(12)}
          onClick={() => step(12, 1)}
          className={arrow}
        >
          <ChevronsRight aria-hidden className="size-4" />
        </button>
      </div>
      <button
        type="button"
        aria-pressed={label === thisYear}
        onClick={() => onPick({ kind: 'year', year: thisYear })}
        className={cn(chip(label === thisYear), fit)}
      >
        {t('statistics.thisYear')}
      </button>
      <button
        type="button"
        aria-pressed={period.kind === 'all'}
        onClick={() => onPick({ kind: 'all' })}
        className={cn(chip(period.kind === 'all'), fit)}
      >
        {t('statistics.allTime')}
      </button>
    </div>
  )
}
