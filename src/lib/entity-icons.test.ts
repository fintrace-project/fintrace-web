import { expect, test } from 'vitest'
import { ICON_NAMES } from '@/core/icon-catalog'
import { defaultIcons } from '@/core/workspace-draft'
import { ENTITY_ICONS } from './entity-icons'
import { MORE_ENTITY_ICONS } from './entity-icons-more'

// Either map: the main one is kept small for the overview's and the operation form's bundle limit
test('the web UI draws every default icon', () => {
  for (const icon of defaultIcons()) {
    expect(ENTITY_ICONS.has(icon) || MORE_ENTITY_ICONS.has(icon), icon).toBe(true)
  }
})

test('the web UI draws the icons Core seeds on the system categories', () => {
  for (const icon of ['icon.general.income', 'icon.general.expense', 'icon.general.others']) {
    expect(ENTITY_ICONS.has(icon), icon).toBe(true)
  }
})

test('the web UI draws every name in the catalogue, and nothing else', () => {
  expect(new Set([...ENTITY_ICONS.keys(), ...MORE_ENTITY_ICONS.keys()])).toEqual(new Set(ICON_NAMES))
})

test('a name is drawn by one map only', () => {
  for (const name of MORE_ENTITY_ICONS.keys()) {
    expect(ENTITY_ICONS.has(name), name).toBe(false)
  }
})
