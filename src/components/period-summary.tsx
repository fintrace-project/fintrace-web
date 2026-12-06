import { useTranslation } from 'react-i18next'
import type { Cashflow, CurrencyAmount, ConvertedAmount } from '@/core/api'
import { formatMoney, formatPercent } from '@/core/format'
import { cn } from '@/lib/utils'

// The period's income, expenses, net and the share of income kept, all Core's totals for one currency — or, with
// `converted`, every currency's converted into it. Saved is Core's ratio, which a period with no income has none of
// (3.6b), so it says so; under `converted` there is no Saved at all, Core's ratios being per currency.
export function PeriodSummary({
  totals,
  currency,
  converted = false,
}: {
  totals: Cashflow['totals']
  currency: string
  converted?: boolean
}) {
  const { t } = useTranslation()
  // A converted figure Core could not produce is blank, never a zero
  const of = (amounts: { byCurrency: CurrencyAmount[]; converted?: ConvertedAmount | null }) =>
    converted
      ? amounts.converted?.total
      : (amounts.byCurrency.find((amount) => amount.currency === currency)?.total ?? 0)
  const money = (amount: number | undefined) =>
    amount === undefined ? '—' : formatMoney(amount, currency).replace('-', '−')
  const net = of(totals.net)
  const saved = totals.netRatio.find((each) => each.currency === currency)?.ratio

  // `note`: a sentence in the figure's place, not a figure
  const figures: { label: string; value: string; tone?: string; note?: boolean }[] = [
    {
      label: t('charts.summary.income'),
      value: money(of(totals.income)),
      tone: 'text-positive',
    },
    {
      label: t('charts.summary.expenses'),
      value: money(of(totals.expense)),
      tone: 'text-negative',
    },
    {
      label: t('charts.summary.net'),
      value: money(net),
      tone: net === undefined || net === 0 ? undefined : net > 0 ? 'text-positive' : 'text-negative',
    },
    ...(converted
      ? []
      : [
          saved === undefined
            ? { label: t('charts.summary.saved'), value: t('statistics.noIncome'), note: true }
            : {
                label: t('charts.summary.saved'),
                value: formatPercent(saved).replace('-', '−'),
                // Kept is the net's side: green, red when more was spent than came in
                tone: !saved ? undefined : saved > 0 ? 'text-positive' : 'text-negative',
              },
        ]),
  ]
  const three = figures.length === 3

  return (
    <div role="group" aria-label={t('charts.summary.label')}>
      <dl className={cn('grid grid-cols-2 gap-3', three ? 'md:grid-cols-3' : 'md:grid-cols-4')}>
        {figures.map(({ label, value, tone, note }) => (
          <div
            key={label}
            className={cn(
              'flex flex-col gap-0.5 rounded-2xl border bg-card px-4 py-3',
              // Three on a phone: the net takes the row under income and expenses, never half of it
              three && 'last:col-span-2 md:last:col-span-1',
            )}
          >
            <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
            <dd
              className={cn(
                note
                  ? // As the Top income card says it
                    'flex min-h-7 items-center text-xs text-muted-foreground'
                  : 'text-lg font-extrabold tabular-nums',
                tone,
              )}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
