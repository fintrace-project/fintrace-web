import { useTranslation } from 'react-i18next'
import type { Cashflow, CurrencyAmount, ConvertedAmount } from '@/core/api'
import { formatMoney, formatPercent } from '@/core/format'
import { cn } from '@/lib/utils'

// The period's income, expenses, net and the share of income kept, all Core's totals for one currency — or, with
// `converted`, every currency's converted into it. Saved is blank where Core gives no ratio: a period with no income
// kept nothing and spent nothing of it (3.6b), and Core's ratios are per currency, so never under `converted`.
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
  const saved = converted ? undefined : totals.netRatio.find((each) => each.currency === currency)?.ratio

  const figures = [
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
    {
      label: t('charts.summary.saved'),
      value: saved === undefined ? '—' : formatPercent(saved),
      tone: undefined,
    },
  ]

  return (
    <div role="group" aria-label={t('charts.summary.label')}>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {figures.map(({ label, value, tone }) => (
          <div key={label} className="flex flex-col gap-0.5 rounded-2xl border bg-card px-4 py-3">
            <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
            <dd className={cn('text-lg font-extrabold tabular-nums', tone)}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
