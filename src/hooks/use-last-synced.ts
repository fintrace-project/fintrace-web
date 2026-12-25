import { notifyManager, useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'

// When the newest data on hand came from the server, in epoch milliseconds; 0 before any has
export function useLastSynced() {
  const cache = useQueryClient().getQueryCache()
  const subscribe = useCallback(
    // Batched, as the cache also notifies while another component renders
    (onChange: () => void) => cache.subscribe(notifyManager.batchCalls(onChange)),
    [cache],
  )
  return useSyncExternalStore(subscribe, () =>
    cache.getAll().reduce((newest, { state }) => Math.max(newest, state.dataUpdatedAt), 0),
  )
}
