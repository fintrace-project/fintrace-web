import { useQuery } from '@tanstack/react-query'
import { api, dataOf } from '@/core/api'
import { withSystemNames } from '@/core/categories'

// Archived ones too, so an old operation keeps its category's name. The cache keeps Core's names; every
// reader gets the seeded ones translated.
export function useCategories(workspaceId: string) {
  return useQuery({
    select: withSystemNames,
    queryKey: ['workspaces', workspaceId, 'categories'],
    queryFn: async ({ signal }) =>
      dataOf(
        await api.GET('/api/v1/workspaces/{workspaceId}/categories', {
          params: { path: { workspaceId }, query: { includeArchived: true } },
          signal,
        }),
      ).items,
  })
}
