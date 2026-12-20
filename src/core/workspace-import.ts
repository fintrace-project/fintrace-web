import { importDump, type ImportJob, type Workspace } from '@/core/api'
import type { ImportSource } from '@/core/import-sources'
import { apiPort, type SendPort } from '@/core/workspace-send'

export interface ImportPort extends Pick<SendPort, 'createWorkspace'> {
  importDump(path: string, file: File): Promise<ImportJob>
}

export const apiImportPort: ImportPort = { createWorkspace: apiPort.createWorkspace, importDump }

// The wizard's Import: the workspace created only now, unless an earlier attempt made it, then the file uploaded to
// it. Errors pass through as they are, so a timeout and an importer's refusal can still be told apart
export async function importNew(
  port: ImportPort,
  body: { workspaceName: string; defaultCurrency: string },
  upload: { source: ImportSource; file: File },
  known: string | null,
  onCreated: (workspace: Workspace) => void,
): Promise<ImportJob> {
  let workspaceId = known
  if (workspaceId === null) {
    const workspace = await port.createWorkspace(body)
    onCreated(workspace)
    workspaceId = workspace.id
  }
  return port.importDump(upload.source.uploadPath(workspaceId), upload.file)
}
