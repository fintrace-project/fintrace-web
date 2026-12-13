import { ChevronDown, ChevronsUpDown, Globe } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityIcon } from '@/components/entity-icon'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { Account } from '@/core/api'
import { byShare, currencies } from '@/core/currencies'
import { currencySymbol, formatBalance, formatInverseRate, formatMoney, formatShortDate } from '@/core/format'
import { useAccountBalances, useCurrencyTotals } from '@/hooks/use-accounts'
import { accentOf } from '@/lib/accent'
import { cn } from '@/lib/utils'

// The trigger shows this many of the picked currencies' signs
const STACK = 3

type Ticked = 'all' | 'some' | 'none'

const tickedOf = (ids: string[], draft: string[]): Ticked => {
  const on = ids.filter((id) => draft.includes(id)).length
  return on === 0 ? 'none' : on === ids.length ? 'all' : 'some'
}

// A native checkbox in the colour around it; `some` is its third, half-ticked state
function TriCheckbox({
  ticked,
  onChange,
  label,
}: {
  ticked: Ticked
  onChange: (on: boolean) => void
  label?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = ticked === 'some'
  }, [ticked])
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={ticked === 'all'}
      onChange={(event) => onChange(event.target.checked)}
      className="size-5 shrink-0 accent-(--ws)"
    />
  )
}

function CurrencySign({ currency, className }: { currency: string; className?: string }) {
  return (
    <span
      aria-hidden
      style={accentOf(currency)}
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full bg-(--ws-soft) text-sm font-bold text-(--ws)',
        className,
      )}
    >
      {currencySymbol(currency)}
    </span>
  )
}

// The Statistics page's accounts and currencies in one, grouped by currency: each account and each currency's
// accounts ticked together, and the currency several are shown in. Every figure is Core's, today's balances; the
// ticks and the target are a draft until Apply. Every account listed ticked is every account again.
export function AccountsCurrencyPicker({
  workspaceId,
  accounts,
  picked,
  target,
  targets,
  defaultCurrency,
  onApply,
}: {
  workspaceId: string
  accounts: Account[] | undefined
  picked: string[]
  // What several currencies are converted into
  target: string
  // Every currency the workspace holds, Core's order
  targets: string[]
  defaultCurrency: string
  onApply: (ids: string[], target: string) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<string[]>([])
  const [draftTarget, setDraftTarget] = useState(target)
  const [withArchived, setWithArchived] = useState(false)
  const [expanded, setExpanded] = useState<string[]>([])
  const balances = useAccountBalances(workspaceId)
  // The workspace's own target shares the cache the page reads with no target
  const totals = useCurrencyTotals(workspaceId, draftTarget === defaultCurrency ? undefined : draftTarget)

  const all = accounts ?? []
  const isArchived = (id: string) => all.some((account) => account.id === id && account.archived)
  const hasArchived = all.some((account) => account.archived)
  const listed = withArchived ? all : all.filter((account) => !account.archived)
  const listedIds = listed.map((account) => account.id)
  const chosen =
    picked.length === 0
      ? all.filter((account) => !account.archived)
      : all.filter((account) => picked.includes(account.id))
  const chosenCurrencies = targets.filter((currency) =>
    chosen.some((account) => account.currency === currency),
  )
  const converted = totals.data?.converted ?? undefined
  const groups = [
    ...byShare(totals.data?.byCurrency ?? [], converted).map((row) => row.currency),
    ...targets,
    ...listed.map((account) => account.currency),
  ]
    .filter((currency, at, list) => list.indexOf(currency) === at)
    .filter((currency) => listed.some((account) => account.currency === currency))
  const balanceOf = new Map(balances.data?.map((row) => [row.accountId, row]))
  const name = (account: Account) =>
    account.archived ? t('charts.archivedAccount', { name: account.name }) : account.name
  const currencyName = (code: string) => currencies().find((each) => each.code === code)?.name ?? code

  const tick = (ids: string[], on: boolean) =>
    setDraft((current) =>
      on ? [...new Set([...current, ...ids])] : current.filter((id) => !ids.includes(id)),
    )
  const toggleArchived = () => {
    if (withArchived) setDraft((ids) => ids.filter((id) => !isArchived(id)))
    setWithArchived(!withArchived)
  }
  const apply = () => {
    onApply(listed.every((account) => draft.includes(account.id)) ? [] : draft, draftTarget)
    setOpen(false)
  }
  const label =
    picked.length === 0
      ? t('filters.allAccounts')
      : t('filters.currenciesAccounts', {
          currencies: chosenCurrencies.join(', '),
          accounts:
            chosen.length === 1 ? name(chosen[0]!) : t('filters.accountsPicked', { count: chosen.length }),
        })

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // The draft starts from what is applied; groups holding a ticked account open
        if (next) {
          const shown = picked.some(isArchived)
          const ids =
            picked.length === 0
              ? all.filter((account) => shown || !account.archived).map((account) => account.id)
              : picked.filter((id) => all.some((account) => account.id === id))
          setWithArchived(shown)
          setDraft(ids)
          setDraftTarget(target)
          setExpanded(all.filter((account) => ids.includes(account.id)).map((account) => account.currency))
        }
        setOpen(next)
      }}
    >
      <PopoverTrigger
        aria-label={t('filters.accounts')}
        className="flex min-h-11 items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1.5 text-left text-sm font-bold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 sm:self-auto"
      >
        <span className="flex shrink-0 -space-x-2">
          {chosenCurrencies.slice(0, STACK).map((currency) => (
            <CurrencySign key={currency} currency={currency} className="size-7 text-xs ring-2 ring-card" />
          ))}
        </span>
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </PopoverTrigger>
      {/* Portalled out of the page, so it sets the workspace's colour itself */}
      <PopoverContent
        align="start"
        style={accentOf(workspaceId)}
        className="w-[22rem] max-w-[calc(100vw-1rem)] gap-0 rounded-2xl p-0"
      >
        <div className="flex max-h-[55dvh] flex-col overflow-x-hidden overflow-y-auto [scrollbar-width:thin]">
          <label className="flex min-h-14 cursor-pointer items-center gap-3 border-b px-4">
            <TriCheckbox ticked={tickedOf(listedIds, draft)} onChange={(on) => tick(listedIds, on)} />
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
            >
              <Globe className="size-4" />
            </span>
            <span className="flex-1 text-sm font-bold">{t('filters.allAccounts')}</span>
            {converted && (
              <span className="text-xs font-semibold text-muted-foreground tabular-nums">
                {t('filters.approx', { amount: formatMoney(converted.total, converted.currency) })}
              </span>
            )}
          </label>
          {groups.map((currency) => {
            const members = listed.filter((account) => account.currency === currency)
            const ids = members.map((account) => account.id)
            const ticked = tickedOf(ids, draft)
            const open = expanded.includes(currency)
            const total = totals.data?.byCurrency.find((row) => row.currency === currency)?.total
            const inTarget = converted?.byCurrency.find((row) => row.currency === currency)?.total
            const count = ids.filter((id) => draft.includes(id)).length
            return (
              <section key={currency} style={accentOf(currency)} className="border-b">
                <div className="flex items-center gap-1 pr-2">
                  <label className="flex min-h-16 min-w-0 flex-1 cursor-pointer items-center gap-3 pl-4">
                    <TriCheckbox ticked={ticked} onChange={(on) => tick(ids, on)} />
                    <CurrencySign currency={currency} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm">
                        <b>{currency}</b> {currencyName(currency)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {ticked === 'some'
                          ? t('filters.accountsOf', { count, total: ids.length })
                          : t('filters.accountsPicked', { count: ids.length })}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end text-right tabular-nums">
                      {total !== undefined && (
                        <span className="text-sm font-bold">{formatMoney(total, currency)}</span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {currency === draftTarget
                          ? t('filters.displayCurrency')
                          : inTarget !== undefined && converted
                            ? t('filters.approx', { amount: formatMoney(inTarget, converted.currency) })
                            : ''}
                      </span>
                    </span>
                  </label>
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-expanded={open}
                    aria-label={t('filters.currencyAccounts', { currency })}
                    onClick={() =>
                      setExpanded((codes) =>
                        open ? codes.filter((code) => code !== currency) : [...codes, currency],
                      )
                    }
                  >
                    <ChevronDown className={cn('size-4', open && 'rotate-180')} aria-hidden />
                  </Button>
                </div>
                {open && (
                  <ul className="flex flex-col pb-2">
                    {members.map((account) => {
                      const on = draft.includes(account.id)
                      return (
                        <li key={account.id}>
                          <label className="flex min-h-11 cursor-pointer items-center gap-3 pr-4 pl-8 hover:bg-muted/50">
                            <input
                              type="checkbox"
                              checked={on}
                              onChange={(event) => tick([account.id], event.target.checked)}
                              className="size-5 shrink-0 accent-(--ws)"
                            />
                            <span
                              className={cn('flex min-w-0 flex-1 items-center gap-3', !on && 'opacity-50')}
                            >
                              <EntityIcon entity={account} className="size-7" />
                              <span className="min-w-0 flex-1 truncate text-sm">{name(account)}</span>
                              <span className="text-sm text-muted-foreground tabular-nums">
                                {formatBalance(balanceOf.get(account.id))}
                              </span>
                            </span>
                          </label>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )
          })}
          {hasArchived && (
            <Button
              size="sm"
              variant="ghost"
              className="mx-2 mt-1 self-start text-muted-foreground"
              onClick={toggleArchived}
            >
              {t(withArchived ? 'filters.hideArchived' : 'filters.showArchived')}
            </Button>
          )}
        </div>
        {targets.length > 1 && (
          <div className="mx-3 mt-3 flex items-center gap-2 rounded-xl bg-muted px-3 py-2">
            <span className="flex-1 text-xs font-semibold text-muted-foreground">
              {t('filters.showTotalsIn')}
            </span>
            <div role="group" aria-label={t('filters.showTotalsIn')} className="flex gap-1">
              {targets.map((currency) => (
                <Button
                  key={currency}
                  size="sm"
                  variant="ghost"
                  aria-pressed={currency === draftTarget}
                  onClick={() => setDraftTarget(currency)}
                  className={cn(
                    currency === draftTarget && 'bg-(--ws) text-white hover:bg-(--ws)/85 hover:text-white',
                  )}
                >
                  {currency}
                </Button>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center gap-2 px-4 py-3">
          <span className="flex-1 text-xs font-bold">
            {t('filters.accountsOf', { count: draft.length, total: listed.length })}
          </span>
          <Button
            variant="secondary"
            onClick={() => {
              setDraft(listedIds)
              setDraftTarget(defaultCurrency)
            }}
          >
            {t('filters.reset')}
          </Button>
          {/* Nothing ticked would filter to nothing: pick at least one */}
          <Button
            disabled={draft.length === 0}
            onClick={apply}
            className="bg-(--ws) font-bold text-white hover:bg-(--ws)/85"
          >
            {t('filters.apply')}
          </Button>
        </div>
        {converted && converted.byCurrency.some((row) => row.currency !== converted.currency && row.rate) && (
          <p className="border-t px-4 py-2 text-xs text-muted-foreground">
            {[
              t('totals.ratesAsOf', { date: formatShortDate(converted.ratesAsOf) }),
              ...converted.byCurrency
                .filter((row) => row.currency !== converted.currency && row.rate)
                .map((row) =>
                  t('filters.rate', {
                    symbol: currencySymbol(converted.currency),
                    rate: formatInverseRate(row.rate!),
                    currency: currencySymbol(row.currency),
                  }),
                ),
            ].join(' · ')}
          </p>
        )}
      </PopoverContent>
    </Popover>
  )
}
