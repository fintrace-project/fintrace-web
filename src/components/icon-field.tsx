import { lazy, Suspense, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { EntityIcon } from '@/components/entity-icon'

const IconPicker = lazy(() => import('@/components/icon-picker'))

// A form with an icon button: the form places the button, and the picker takes the form's place while one is
// chosen, the form still shown while the picker's chunk loads. The form's own state lives above this, so whatever
// was typed survives the trip.
export function IconField({
  name,
  colorId,
  icon,
  onPick,
  children,
}: {
  name: string
  // Whose colour the icon is shown in
  colorId: string
  icon: string | null
  onPick: (icon: string | null) => void
  children: (iconButton: ReactNode) => ReactNode
}) {
  const [picking, setPicking] = useState(false)
  const { t } = useTranslation()

  const form = children(
    <button
      type="button"
      aria-label={t('iconPicker.open')}
      onClick={() => setPicking(true)}
      className="shrink-0 rounded-control outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <EntityIcon entity={{ id: colorId, name, icon }} className="size-11" />
    </button>,
  )

  if (!picking) {
    return form
  }
  return (
    <Suspense fallback={form}>
      <IconPicker
        name={name}
        colorId={colorId}
        icon={icon}
        onCancel={() => setPicking(false)}
        onSave={(picked) => {
          onPick(picked)
          setPicking(false)
        }}
      />
    </Suspense>
  )
}
