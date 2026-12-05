import { useTranslation } from 'react-i18next'
import type { CurrencyAmounts } from '@/core/api'
import { coverageOf } from '@/core/charts/windows'
import { uncoveredIn } from '@/core/currencies'
import { cn } from '@/lib/utils'

// Under a converted chart, what its period leaves out. With nothing converted, a chart that fell back to one
// currency's own accounts names it; one that did not says so.
export function ChartCoverageNote({ figures, fallback }: { figures: CurrencyAmounts[]; fallback?: string }) {
  const { t } = useTranslation()
  const coverage = coverageOf(figures)
  if (coverage === 'full') return null
  if (coverage === 'none' && fallback) {
    return <CoverageNote missing={[]} unavailable currency={fallback} />
  }
  return (
    <p className="text-xs font-semibold text-warning">
      {coverage === 'none'
        ? t('charts.notConverted')
        : t('charts.partlyCovered', { currencies: uncoveredIn(...figures).join(' · ') })}
    </p>
  )
}

// A converted figure never implies full coverage (§11.4): the one line under a card naming the currencies its
// figures leave out, or saying that nothing converted and the card shows the picked currency's own accounts
export function CoverageNote({
  missing,
  unavailable,
  currency,
  className,
}: {
  missing: string[]
  unavailable: boolean
  currency: string
  className?: string
}) {
  const { t } = useTranslation()
  if (unavailable) {
    return (
      <p className={cn('text-xs text-muted-foreground', className)}>
        {t('totals.conversionUnavailable', { currency })}
      </p>
    )
  }
  if (missing.length === 0) return null
  return (
    <p className={cn('text-xs font-semibold text-warning', className)}>
      {t('totals.notIncluded', { currencies: missing.join(' · ') })}
    </p>
  )
}
