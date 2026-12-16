import { CircleOff, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityIcon } from '@/components/entity-icon'
import { Button } from '@/components/ui/button'
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { findIcons, ICON_CHIPS, iconLabel, type IconChip } from '@/core/icon-catalog'
import { ENTITY_ICONS } from '@/lib/entity-icons'
import { MORE_ENTITY_ICONS } from '@/lib/entity-icons-more'
import { cn } from '@/lib/utils'

const pictureOf = (name: string) => ENTITY_ICONS.get(name) ?? MORE_ENTITY_ICONS.get(name)

const cellClass =
  'flex h-11 items-center justify-center rounded-control bg-muted text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&>svg]:size-5'

// Takes the name dialog's place rather than opening over it, so a phone never stacks two dialogs; the whole set is
// drawn here, which is why it is a chunk of its own
export default function IconPicker({
  name,
  colorId,
  icon,
  onCancel,
  onSave,
}: {
  name: string
  colorId: string
  icon: string | null
  onCancel: () => void
  onSave: (icon: string | null) => void
}) {
  const [chosen, setChosen] = useState(icon)
  const [query, setQuery] = useState('')
  const [chip, setChip] = useState<IconChip>('all')
  const { t } = useTranslation()
  const found = findIcons(query, chip)
  const offersNone = chip === 'all' && !query.trim()

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <DialogHeader className="flex-row items-center gap-3 text-left">
        <EntityIcon entity={{ id: colorId, name, icon: chosen }} className="size-14 rounded-xl" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <DialogTitle className="truncate">{name}</DialogTitle>
          <DialogDescription>
            {chosen ? t('iconPicker.current', { label: iconLabel(chosen) }) : t('iconPicker.none')}
          </DialogDescription>
        </div>
      </DialogHeader>

      <div className="relative">
        <Search
          aria-hidden
          className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          aria-label={t('iconPicker.searchLabel')}
          placeholder={t('iconPicker.search')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11 pl-9"
        />
      </div>

      <div role="group" aria-label={t('iconPicker.chipsLabel')} className="flex flex-wrap gap-1.5">
        {ICON_CHIPS.map((each) => (
          <button
            key={each}
            type="button"
            aria-pressed={chip === each}
            onClick={() => setChip(each)}
            className={cn(
              'h-9 rounded-full px-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
              chip === each ? 'bg-foreground text-background' : 'bg-muted text-foreground',
            )}
          >
            {t(`iconPicker.chips.${each}`)}
          </button>
        ))}
      </div>

      <div className="max-h-[40dvh] min-h-0 overflow-y-auto border-b pb-3">
        {found.length === 0 && !offersNone ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t('iconPicker.empty')}</p>
        ) : (
          <div className="grid grid-cols-5 gap-2 p-0.5 sm:grid-cols-6 md:grid-cols-8">
            {offersNone && (
              <button
                type="button"
                aria-label={t('iconPicker.none')}
                aria-pressed={chosen === null}
                onClick={() => setChosen(null)}
                className={cn(cellClass, 'text-muted-foreground', chosen === null && 'ring-2 ring-primary')}
              >
                <CircleOff aria-hidden />
              </button>
            )}
            {found.map((each) => (
              <button
                key={each}
                type="button"
                aria-label={iconLabel(each)}
                aria-pressed={chosen === each}
                onClick={() => setChosen(each)}
                className={cn(cellClass, chosen === each && 'ring-2 ring-primary')}
              >
                {pictureOf(each)}
              </button>
            ))}
          </div>
        )}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} className="h-11 md:h-9">
          {t('common.cancel')}
        </Button>
        <Button type="button" onClick={() => onSave(chosen)} className="h-11 font-bold md:h-9">
          {t('common.save')}
        </Button>
      </DialogFooter>
    </div>
  )
}
