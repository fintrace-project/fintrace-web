import { useTranslation } from 'react-i18next'
import type { Cashflow } from '@/core/api'
import { formatMoney, formatPercent } from '@/core/format'
import { cn } from '@/lib/utils'

// The period's income, expenses, net and the share of income kept, all Core's totals for one currency. Saved is
// blank where Core gives no ratio: a period with no income kept nothing and spent nothing of it (3.6b).
export function PeriodSummary({ totals, currency }: { totals: Cashflow['totals']; currency: string }) {
  const { t } = useTranslation()
  const of = (amounts: { byCurrency: { currency: string; total: number }[] }) =>
    amounts.byCurrency.find((amount) => amount.currency === currency)?.total ?? 0
  const net = of(totals.net)
  const saved = totals.netRatio.find((each) => each.currency === currency)?.ratio

  const figures = [
    {
      label: t('charts.summary.income'),
      value: formatMoney(of(totals.income), currency),
      tone: 'text-positive',
    },
    {
      label: t('charts.summary.expenses'),
      value: formatMoney(of(totals.expense), currency),
      tone: 'text-negative',
    },
    {
      label: t('charts.summary.net'),
      value: formatMoney(net, currency).replace('-', '−'),
      tone: net > 0 ? 'text-positive' : net < 0 ? 'text-negative' : undefined,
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
