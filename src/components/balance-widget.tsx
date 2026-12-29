import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isoDate } from '@/core/dates'
import { LoadError } from '@/components/load-error'
import type { ConvertedAmount, CurrencyAmount, Workspace } from '@/core/api'
import { ChangeFigure } from '@/components/change-chip'
import { CoverageNote } from '@/components/coverage-note'
import type { BalanceChange } from '@/core/balance-change'
import { byShare, convertedRow, nothingConverted, uncoveredIn } from '@/core/currencies'
import {
  currencySymbol,
  formatMoney,
  formatPercent,
  formatShortDate,
  formatInverseRate,
  splitMoney,
} from '@/core/format'
import { useCurrencyTotals } from '@/hooks/use-accounts'
import { accentOf } from '@/lib/accent'
import { cn } from '@/lib/utils'

// Everything held, converted by Core into the display currency (4.13b), and each currency's own total with its
// share and its converted amount. A row picks the display currency, which the overview holds so the panels below
// follow it.
export function BalanceWidget({
  workspace,
  display,
  onPick,
  className,
}: {
  workspace: Workspace
  display: string
  onPick: (currency: string) => void
  className?: string
}) {
  const totals = useCurrencyTotals(workspace.id, display)
  const { t } = useTranslation()
  const [today] = useState(() => isoDate(new Date()))

  const rows = totals.data?.byCurrency
  const converted = totals.data?.converted ?? undefined

  return (
    <section
      aria-label={t('totals.balance')}
      className={cn('flex flex-col gap-2.5 rounded-2xl border bg-card px-4 py-3', className)}
    >
      <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
        <h2 className="text-caption">{t('totals.balance')}</h2>
        <span className="text-caption">{formatShortDate(today)}</span>
      </div>

      <Headline
        total={
          converted
            ? { currency: converted.currency, total: converted.total }
            : rows?.find((row) => row.currency === display)
        }
      />
      {totals.data && (
        <CoverageNote
          missing={uncoveredIn(totals.data)}
          unavailable={nothingConverted(totals.data)}
          currency={display}
          className="-mt-2"
        />
      )}

      {totals.error ? (
        <LoadError
          title={t('errors.loadTotals')}
          error={totals.error}
          onRetry={() => void totals.refetch()}
        />
      ) : !rows ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('accounts.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {byShare(rows, converted).map(({ currency, total }) => (
            <li key={currency}>
              <CurrencyRow
                currency={currency}
                total={total}
                share={convertedRow(converted, currency)}
                target={converted?.currency}
                active={currency === display}
                onPick={() => onPick(currency)}
              />
            </li>
          ))}
        </ul>
      )}
      {converted && (
        <footer className="mt-auto border-t pt-2 text-xs text-muted-foreground">
          {t('totals.ratesAsOf', { date: formatShortDate(converted.ratesAsOf) })}
        </footer>
      )}
    </section>
  )
}

function Headline({ total }: { total: CurrencyAmount | undefined }) {
  if (!total) {
    return (
      <p aria-hidden className="text-4xl leading-none font-extrabold text-muted-foreground/40">
        —
      </p>
    )
  }
  const { whole, fraction } = splitMoney(total.total, total.currency)
  return (
    <p className="text-4xl leading-none font-extrabold tracking-tight">
      {whole}
      <span className="text-2xl text-muted-foreground">{fraction}</span>
    </p>
  )
}

// A currency's own total; when Core converted it, its share of the converted total drawn as the row's bar, and in
// any currency but the target, the rate and what it is worth in the target. With onPick the row is a button.
export function CurrencyRow({
  currency,
  total,
  share,
  target,
  change,
  active = false,
  onPick,
}: {
  currency: string
  total: number
  share: ConvertedAmount['byCurrency'][number] | undefined
  target: string | undefined
  // Over a period, in the row's own currency
  change?: BalanceChange
  active?: boolean
  onPick?: () => void
}) {
  const { t } = useTranslation()
  const { whole, fraction } = splitMoney(total, currency)
  const ratio = share?.share
  const foreign = share && target && target !== currency ? { share, target } : undefined
  const rate = foreign?.share.rate != null ? formatInverseRate(foreign.share.rate) : undefined
  // A share that rounds to none, though there is some, reads "<1%"
  const percent =
    ratio == null
      ? undefined
      : ratio > 0 && ratio < 0.005
        ? t('totals.shareUnder', { share: formatPercent(0.01) })
        : formatPercent(ratio)
  const rateText =
    foreign && rate !== undefined
      ? t('totals.rate', { symbol: currencySymbol(foreign.target), rate })
      : undefined
  const detail =
    foreign && rate !== undefined && percent !== undefined
      ? t('totals.rateAndShare', { symbol: currencySymbol(foreign.target), rate, share: percent })
      : (rateText ?? percent)
  const row = cn(
    'relative flex min-h-15 w-full items-center gap-3 overflow-hidden rounded-xl border bg-muted/50 px-2.5 py-2 text-left',
    active ? 'border-(--ws)' : 'border-transparent',
  )

  const content = (
    <>
      {ratio != null && (
        <span
          aria-hidden
          style={{ ...accentOf(currency), width: `${ratio * 100}%` }}
          className="absolute inset-y-0 left-0 bg-(--ws-soft)"
        />
      )}
      <span
        aria-hidden
        style={accentOf(currency)}
        className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-card text-[11px] font-extrabold text-(--ws)"
      >
        {currencySymbol(currency)}
      </span>
      {/* The amount keeps its width; the code and its line take what is left and truncate. The line is for the
          eye: the sentences below say the rate and the share to a screen reader, whole. */}
      <span className="relative flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-bold">{currency}</span>
        {detail !== undefined && (
          <span aria-hidden className="truncate text-xs text-muted-foreground tabular-nums">
            {detail}
          </span>
        )}
      </span>
      <span className="relative flex shrink-0 flex-col items-end">
        <span className="text-row font-extrabold whitespace-nowrap">
          {whole}
          <span className="text-caption font-bold text-muted-foreground">{fraction}</span>
        </span>
        {/* One line for both, so a row is two lines tall with a change or without */}
        {(change || foreign) && (
          <span className="flex items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground">
            {change && <ChangeFigure change={change} currency={currency} compact className="bg-card py-px" />}
            {foreign &&
              t('totals.converted', {
                amount: formatMoney(foreign.share.total, foreign.target).replace('-', '−'),
              })}
          </span>
        )}
      </span>
      {rateText !== undefined && <span className="sr-only">{rateText}</span>}
      {percent !== undefined && <span className="sr-only">{t('totals.share', { share: percent })}</span>}
    </>
  )

  return onPick ? (
    <button
      type="button"
      aria-pressed={active}
      onClick={onPick}
      className={cn(row, 'transition-colors hover:bg-muted')}
    >
      {content}
    </button>
  ) : (
    <div className={row}>{content}</div>
  )
}
