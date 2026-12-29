import { useTranslation } from 'react-i18next'
import type { BalanceChange } from '@/core/balance-change'
import {
  formatCompact,
  formatMoney,
  formatMonthYear,
  formatShortDate,
  formatSignedPercent,
} from '@/core/format'
import { cn } from '@/lib/utils'

const chip = 'rounded-md bg-muted px-1.5 py-0.5 text-xs font-semibold'

// Core's figure and its percentage, a chip each, in the colour of their direction. `compact` is for a tight row that
// names the currency: no currency, no percentage on a phone, a screen reader still hearing both whole.
export function ChangeFigure({
  change: { amount, ratio },
  currency,
  compact = false,
  className,
}: {
  change: BalanceChange
  currency: string
  compact?: boolean
  // For each chip
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap',
        amount > 0 ? 'text-positive' : 'text-negative',
      )}
    >
      <span className={cn(chip, className)}>
        <span aria-hidden>{amount > 0 ? '▲' : '▼'} </span>
        {/* The arrow carries the sign, so the figure is shown as a magnitude */}
        {compact && <span aria-hidden>{formatCompact(Math.abs(amount))}</span>}
        <span className="sr-only">{t(amount > 0 ? 'change.up' : 'change.down')} </span>
        <span className={cn(compact && 'sr-only')}>{formatMoney(Math.abs(amount), currency)}</span>
      </span>
      {ratio !== undefined && (
        <>
          {' '}
          <span className={cn(chip, className, compact && 'max-sm:sr-only')}>
            {formatSignedPercent(ratio)}
          </span>
        </>
      )}
    </span>
  )
}

// What a change is measured from: the day whose closing balance it starts at, or for a whole history its first month
export type ChangeStart = { day: string } | { month: string }

// A balance's change over a span and what it is measured from; a dash while it loads
export function ChangeLine({
  change,
  currency,
  start,
  className,
}: {
  change: BalanceChange | undefined
  currency: string
  start: ChangeStart | undefined
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <p className={cn('flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground', className)}>
      {change ? (
        <ChangeFigure change={change} currency={currency} />
      ) : (
        <span aria-hidden className={chip}>
          —
        </span>
      )}
      {start &&
        ('day' in start
          ? t('change.versus', { date: formatShortDate(start.day) })
          : t('change.since', { month: formatMonthYear(start.month) }))}
    </p>
  )
}
