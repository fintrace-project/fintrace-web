import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { AccountsPanel } from '@/components/accounts-panel'
import { PageHeader } from '@/components/page-header'
import { CARD_DAYS } from '@/hooks/use-account-card'
import { useWorkspace } from '@/hooks/use-workspaces'

export function AccountsPage() {
  // WorkspaceLayout renders this page only for a workspace id it has found
  const workspace = useWorkspace(useParams().workspaceId)!
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('sections.accounts')} subtitle={t('accounts.span', { count: CARD_DAYS })} />
      <AccountsPanel workspace={workspace} linked />
    </div>
  )
}
