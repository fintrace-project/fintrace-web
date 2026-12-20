import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { ImportPanel } from '@/components/import-panel'
import { Panel, Pending } from '@/components/panel'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import type { Workspace } from '@/core/api'
import { uploadStarted } from '@/core/import-upload'
import { useImportDump } from '@/hooks/use-workspace-mutations'
import { useWorkspace } from '@/hooks/use-workspaces'

export function WorkspaceImportPage() {
  // WorkspaceLayout renders this page only for a workspace it has found
  const workspace = useWorkspace(useParams().workspaceId)!
  const importDump = useImportDump(workspace.id)
  const { t } = useTranslation()

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader title={t('import.title')} />
      {/* The upload comes first: a finished import has already moved the workspace out of NEW */}
      {uploadStarted(importDump) || workspace.status === 'NEW' ? (
        <ImportPanel workspaceName={workspace.name} workspaceId={workspace.id} upload={importDump} />
      ) : (
        <ImportClosed workspace={workspace} />
      )}
    </div>
  )
}

function ImportClosed({ workspace }: { workspace: Workspace }) {
  const { t } = useTranslation()
  if (workspace.status === 'IMPORTING') {
    return (
      <Panel title={t('import.running.title')}>
        <Pending>{t('import.running.text')}</Pending>
      </Panel>
    )
  }
  return (
    <Panel title={t('import.closed.title')}>
      <Pending>{t('import.closed.text', { workspace: workspace.name })}</Pending>
      <div>
        <Button asChild className="h-11 rounded-control px-5 font-bold">
          <Link to="/workspaces/new">{t('import.closed.action')}</Link>
        </Button>
      </div>
    </Panel>
  )
}
