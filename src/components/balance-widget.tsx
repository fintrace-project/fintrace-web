import { useTranslation } from 'react-i18next'
import { LoadError } from '@/components/load-error'
import type { ConvertedAmount, CurrencyAmount, Workspace } from '@/core/api'
import { byShare } from '@/core/currencies'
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
// follow it. The month's change waits for Core to serve it (3.15).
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

  const rows = totals.data?.byCurrency
  const converted = totals.data?.converted ?? undefined

  return (
    <section
      aria-label={t('totals.balance')}
      className={cn('flex flex-col gap-2.5 rounded-2xl border bg-card px-4 py-3', className)}
    >
      <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
        <h2 className="text-caption">{t('totals.balance')}</h2>
        <span>{t('totals.monthChange', { change: '—' })}</span>
      </div>

      <Headline
        total={
          converted
            ? { currency: converted.currency, total: converted.total }
            : rows?.find((row) => row.currency === display)
        }
      />
      {rows && <Coverage held={rows.map((row) => row.currency)} converted={converted} display={display} />}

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
                share={converted?.byCurrency.find((row) => row.currency === currency)}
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

// A converted figure never implies full coverage (§11.4): a held currency Core could not convert is named, and with
// nothing converted the headline is the display currency's own accounts
function Coverage({
  held,
  converted,
  display,
}: {
  held: string[]
  converted: ConvertedAmount | undefined
  display: string
}) {
  const { t } = useTranslation()
  if (!converted) {
    return (
      <p className="-mt-2 text-xs text-muted-foreground">
        {t('totals.conversionUnavailable', { currency: display })}
      </p>
    )
  }
  const missing = held.filter((currency) => !converted.coveredCurrencies.includes(currency))
  if (missing.length === 0) return null
  return (
    <p className="-mt-2 text-xs font-semibold text-warning">
      {t('totals.notIncluded', { currencies: missing.join(' · ') })}
    </p>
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
// any currency but the target, the rate and what it is worth in the target
function CurrencyRow({
  currency,
  total,
  share,
  target,
  active,
  onPick,
}: {
  currency: string
  total: number
  share: ConvertedAmount['byCurrency'][number] | undefined
  target: string | undefined
  active: boolean
  onPick: () => void
}) {
  const { t } = useTranslation()
  const { whole, fraction } = splitMoney(total, currency)
  const ratio = share?.share
  const foreign = share && target && target !== currency ? { share, target } : undefined
  const rate = foreign?.share.rate != null ? formatInverseRate(foreign.share.rate) : undefined

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onPick}
      className={cn(
        'relative flex min-h-14 w-full items-center gap-3 overflow-hidden rounded-xl border bg-muted/50 px-2.5 py-2 text-left transition-colors hover:bg-muted',
        active ? 'border-(--ws)' : 'border-transparent',
      )}
    >
      {/* A negative share draws no bar and one above 1 a full one; the figure itself is announced below */}
      {ratio != null && (
        <span
          aria-hidden
          style={{ ...accentOf(currency), width: `${Math.min(Math.max(ratio, 0), 1) * 100}%` }}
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
      <span className="relative flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1.5">
          <span className="text-sm font-bold">{currency}</span>
          {foreign && rate !== undefined && (
            <span className="rounded-full border bg-card px-1.5 text-[11px] font-semibold whitespace-nowrap text-muted-foreground tabular-nums">
              {t('totals.rate', { symbol: currencySymbol(foreign.target), rate })}
            </span>
          )}
        </span>
        {foreign && (
          <span className="text-xs whitespace-nowrap text-muted-foreground">
            {t('totals.converted', {
              amount: formatMoney(foreign.share.total, foreign.target).replace('-', '−'),
            })}
          </span>
        )}
      </span>
      <span className="relative text-row font-extrabold whitespace-nowrap">
        {whole}
        <span className="text-caption font-bold text-muted-foreground">{fraction}</span>
      </span>
      {ratio != null && (
        <span className="sr-only">
          {t('totals.share', { share: formatPercent(ratio).replace('-', '−') })}
        </span>
      )}
    </button>
  )
}
