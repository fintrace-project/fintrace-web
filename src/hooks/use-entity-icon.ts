import { useEffect, useSyncExternalStore, type ReactElement } from 'react'
import { ENTITY_ICONS } from '@/lib/entity-icons'

let more: ReadonlyMap<string, ReactElement> | null = null
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Fetched once, by the first icon outside ENTITY_ICONS; until it arrives that icon shows the initials
const loadMore = () => {
  loading ??= import('@/lib/entity-icons-more').then(({ MORE_ENTITY_ICONS }) => {
    more = MORE_ENTITY_ICONS
    listeners.forEach((listener) => listener())
  })
}

// The picture for an icon name, or undefined for null and for a name with no picture: the initials
export function useEntityIcon(name: string | null | undefined): ReactElement | undefined {
  const common = name ? ENTITY_ICONS.get(name) : undefined
  const needsMore = !!name && !common
  const loaded = useSyncExternalStore(subscribe, () => more)
  useEffect(() => {
    if (needsMore) {
      loadMore()
    }
  }, [needsMore])
  return common ?? (name ? loaded?.get(name) : undefined)
}
