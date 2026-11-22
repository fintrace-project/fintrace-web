import { Navigate } from 'react-router'
import { useMediaQuery, WIDE } from '@/hooks/use-media-query'
import { useWorkspaces } from '@/hooks/use-workspaces'
import { lastWorkspace } from '@/lib/last-workspace'

// Where every session starts (the BFF's sign-in callback returns to `/`). On a phone, the Operations page of
// the workspace last opened, its form ready; otherwise, or with nothing to return to, the list.
export function EntryPage() {
  const wide = useMediaQuery(WIDE)
  const workspaces = useWorkspaces()

  if (workspaces.isPending) {
    return null
  }
  const last = lastWorkspace()
  const workspace = workspaces.data?.find((each) => each.id === last)
  if (wide || !workspace) {
    return <Navigate to="/workspaces" replace />
  }
  return <Navigate to={`/w/${workspace.id}/operations`} replace />
}
