import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'
import type { CurrencyAmounts } from '@/core/api'
import { convertedOthers, ratesIn } from '@/core/currencies'
import { currencySymbol, formatInverseRate, formatShortDate } from '@/core/format'
import { cn } from '@/lib/utils'

// Under a card whose figures hold other currencies' money converted into the display one, so they do not read as
// the display currency's accounts alone (4.13c); nothing when there was nothing to convert. Opens on the currencies
// converted and the rates the card's own figures were converted at.
export function ConvertedScope({
  figures,
  currency,
  className,
  children,
}: {
  figures: CurrencyAmounts[]
  currency: string
  className?: string
  // The trigger's words when a whole sentence places it, through <Trans>
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const others = convertedOthers(figures, currency)
  if (others.length === 0) return null
  const rates = ratesIn(figures, others)
  // The figures' rates are as old as their oldest (D8)
  const asOf = rates.map((each) => each.asOf).sort()[0]

  return (
    <Popover>
      <PopoverTrigger
        // A full touch target that adds no height to its line
        className={cn(
          '-my-3 inline-flex min-h-11 items-center self-start text-xs text-muted-foreground/70 underline decoration-dotted underline-offset-2 md:min-h-9',
          className,
        )}
      >
        {children ?? t('totals.convertedTo', { currency })}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64">
        <PopoverHeader>
          <PopoverTitle>{t('totals.convertedTo', { currency })}</PopoverTitle>
          <PopoverDescription className="text-xs">{t('totals.convertedDetails')}</PopoverDescription>
        </PopoverHeader>
        <dl className="flex flex-col gap-1">
          {rates.map(({ currency: other, rate }) => (
            <div key={other} className="flex items-baseline justify-between gap-3">
              <dt className="font-semibold">{other}</dt>
              <dd className="text-muted-foreground tabular-nums">
                {t('totals.rate', { symbol: currencySymbol(currency), rate: formatInverseRate(rate) })}
              </dd>
            </div>
          ))}
        </dl>
        {asOf && (
          <p className="border-t pt-2 text-xs text-muted-foreground">
            {t('totals.ratesAsOf', { date: formatShortDate(asOf) })}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
