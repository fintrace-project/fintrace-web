import { t } from '@/core/i18n'
import messages from '@/core/i18n/en.yml'

export type IconChip =
  'all' | 'money' | 'work' | 'food' | 'transport' | 'home' | 'health' | 'leisure' | 'shopping' | 'people'

export const ICON_CHIPS: readonly IconChip[] = [
  'all',
  'money',
  'work',
  'food',
  'transport',
  'home',
  'health',
  'leisure',
  'shopping',
  'people',
]

type IconGroup = keyof (typeof messages)['iconNames']

// Core's 15 groups are too many chips for a phone's width, so neighbours share one
const CHIP_OF_GROUP: Record<IconGroup, Exclude<IconChip, 'all'>> = {
  general: 'money',
  finance: 'money',
  work: 'work',
  food: 'food',
  transport: 'transport',
  travel: 'transport',
  home: 'home',
  health: 'health',
  personal: 'health',
  leisure: 'leisure',
  entertainment: 'leisure',
  online: 'leisure',
  shopping: 'shopping',
  family: 'people',
  giving: 'people',
}

export const ICON_NAMES: readonly string[] = Object.entries(messages.iconNames).flatMap(([group, names]) =>
  Object.keys(names).map((name) => `icon.${group}.${name}`),
)

const groupOf = (name: string) => name.split('.')[1] as IconGroup

export const chipOf = (name: string): Exclude<IconChip, 'all'> => CHIP_OF_GROUP[groupOf(name)]

export function iconLabel(name: string): string {
  const key = `iconNames.${name.slice('icon.'.length)}`
  return t(key, { defaultValue: name })
}

export function findIcons(query: string, chip: IconChip): string[] {
  const wanted = query.trim().toLocaleLowerCase()
  return ICON_NAMES.filter((name) => {
    if (chip !== 'all' && chipOf(name) !== chip) {
      return false
    }
    if (!wanted) {
      return true
    }
    const chipName = t(`iconPicker.chips.${chipOf(name)}`)
    return [iconLabel(name), chipName].some((text) => text.toLocaleLowerCase().includes(wanted))
  })
}
