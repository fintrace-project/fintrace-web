import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { api, dataOf, importDump, type Workspace } from '@/core/api'
import type { ImportSource } from '@/core/import-sources'
import type { ImportUpload } from '@/core/import-upload'
import { apiImportPort, importNew } from '@/core/workspace-import'

// Core answers every surviving write with the workspace and its new version: put it in the list, no refetch
function replaceInList(queryClient: QueryClient, workspace: Workspace) {
  queryClient.setQueryData<Workspace[]>(['workspaces'], (list) =>
    list?.map((each) => (each.id === workspace.id ? workspace : each)),
  )
}

export function useEditWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: { version: number; workspaceName: string; defaultCurrency: string }) =>
      dataOf(await api.PUT('/api/v1/workspaces/{workspaceId}', { params: { path: { workspaceId } }, body })),
    onSuccess: (workspace) => replaceInList(queryClient, workspace),
  })
}

export function useSetArchived(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ archived, version }: { archived: boolean; version: number }) => {
      const options = { params: { path: { workspaceId }, query: { version } } }
      return dataOf(
        archived
          ? await api.POST('/api/v1/workspaces/{workspaceId}/archive', options)
          : await api.DELETE('/api/v1/workspaces/{workspaceId}/archive', options),
      )
    },
    onSuccess: (workspace) => replaceInList(queryClient, workspace),
  })
}

export function useDeleteWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (version: number) => {
      await api.DELETE('/api/v1/workspaces/{workspaceId}', {
        params: { path: { workspaceId }, query: { version } },
      })
    },
    // A refetch rather than a cache edit: the caller navigates away first, so the page never sees its
    // workspace vanish and render "not found" for a moment
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['workspaces', workspaceId] })
      void queryClient.invalidateQueries({ queryKey: ['workspaces'], exact: true })
    },
  })
}

// The wizard's Import: the workspace is created by the first attempt and kept, so a retry uploads to it again.
// `onCreateRefused` hears a create Core refused, when nothing exists yet.
export function useImportNew(
  body: { workspaceName: string; defaultCurrency: string },
  onCreateRefused: (error: Error) => void,
): ImportUpload & { workspaceId: string | null } {
  const queryClient = useQueryClient()
  const [workspaceId, setWorkspaceId] = useState<string | null>(null)
  // State lags a double tap within one frame, and a failure reported in the same tick as the create; refs do not
  const busy = useRef(false)
  const created = useRef<string | null>(null)
  const mutation = useMutation({
    mutationFn: (upload: { source: ImportSource; file: File }) =>
      importNew(apiImportPort, body, upload, created.current, (workspace) => {
        created.current = workspace.id
        setWorkspaceId(workspace.id)
        queryClient.setQueryData<Workspace[]>(['workspaces'], (list) => list && [...list, workspace])
      }),
    onSettled: () => {
      busy.current = false
      void queryClient.invalidateQueries({ queryKey: ['workspaces'], exact: true })
    },
  })
  return {
    isPending: mutation.isPending,
    data: mutation.data,
    error: mutation.error,
    reset: mutation.reset,
    workspaceId,
    mutate: (upload) => {
      if (busy.current) {
        return
      }
      busy.current = true
      mutation.mutate(upload, {
        onError: (error) => {
          if (created.current === null) {
            onCreateRefused(error)
          }
        },
      })
    },
  }
}

export function useImportDump(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ source, file }: { source: ImportSource; file: File }) =>
      importDump(source.uploadPath(workspaceId), file),
    // Succeeded, failed or timed out, the workspace's status may have moved, and an import fills every list in it
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['workspaces'], exact: true })
      void queryClient.invalidateQueries({ queryKey: ['workspaces', workspaceId] })
    },
  })
}
