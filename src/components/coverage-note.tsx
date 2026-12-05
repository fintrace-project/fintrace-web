import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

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
